import * as THREE from 'three';
import { ENTER, GROPEN, MELLANSLAG, SKARMEN, SLACKT, TJOCK, type Tangent } from '../../regler/kontor/tangenterna';
import { boll, brada, cyl, farga, glsl, kantad, kontur, lada, malatMaterial, pa, ring, ror, slump } from '../former';
import { tassmarke, VEMFARG } from '../ringar';
import { klam, lagg, mjuk, mot, nara, type Del, type Scen } from './del';
import { K, kloss, P, type G, type V3 } from './form';
import { Samling } from './samling';

/** Tangentbordet före den sista dörren: tangenterna som lyser i hundarnas färger, sladdarna mellan dem, Enter och skärmen som fäller sig till en bro. */
type Vem = 'skall' | 'klibb';
const { sin, max, min } = Math, MITT = (GROPEN.z0 + GROPEN.z1) / 2, LANGD = GROPEN.z0 - GROPEN.z1, HOLJE = '#454d78', MORK = '#333a5e', KRAM = '#fff1d6', RUTA = { b: 8.8, h: 7.3, y: 0.5 };
const LJUS = { skall: '#7cc4ff', klibb: '#ffd25e' } as const;
/** Hur mycket var och en av delarna lyser. Grafikkortet läser det för varje led, så att allt ändå ritas i ett anrop. */
const DELAR = 80;

/** Hatten på en tangent, med ovansidan i noll: bred nere och smal upptill, med en grop för tassarna. */
function hatt(b: number, d: number, f: string, topp: string): G[] {
  const t = TJOCK - 0.1, g = lada(b, t, d, f, 0.16), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const s = 1 - 0.1 * klam(p.getY(i) / t + 0.5); p.setX(i, p.getX(i) * s); p.setZ(i, p.getZ(i) * s); }
  g.computeVertexNormals();
  return [pa(g, 0, -t / 2, 0), kantad(pa(lada(b * 0.76, 0.05, d * 0.76, topp, 0.02), 0, -0.01, 0), 0)];
}
/** Linjens tjocklek står i formen, och då måste alla delar ha den. */
const medKant = (form: G[]) => form.map((g) => (g.attributes.kontur ? g : kantad(g)));
/** Pilen på Enter, som på en riktig tangent: ner och sedan åt vänster. */
const pilen = (f: string): G => kantad(pa(ror([[1, 0, -0.55], [1, 0, 0.15], [0.85, 0, 0.3], [-0.7, 0, 0.3]], 0.1, f, 22, 8), 0, 0, 0, [0, 0, 0], [1, 0.35, 1]), 0.5);
const spetsen = (f: string): G => kantad(farga(new THREE.ConeGeometry(0.4, 0.62, 3).rotateX(P).rotateZ(-P / 2).rotateX(P / 2).scale(1, 0.12, 1), f), 0.5);

/** Pappersremsorna från dokumentförstöraren: breda lager av krulliga remsor som ligger kors och tvärs, med lite ljus från tangenterna. */
const remsorna = () => malatMaterial('pappersremsor', `
{vec2 p=vRum+vec2(.05*sin(tid*.7+vRum.y*.8),.05*sin(tid*.6+vRum.x*.9));vec3 f=${glsl('#8d86ad')};float djup=0.;
for(int i=0;i<4;i++){float n=float(i),a=n*1.13+.35;vec2 q=mat2(cos(a),-sin(a),sin(a),cos(a))*p;q.x+=.16*sin(q.y*2.1+n*2.);float s=q.x/.3,k=floor(s),l=q.y/2.6+h3(vec3(k,n,3.)),m=floor(l),h=h3(vec3(k,m,n+7.));
float in1=smoothstep(.0,.05,min(fract(s),1.-fract(s))-.14)*smoothstep(.0,.02,min(fract(l),1.-fract(l))-.03)*step(.42,h);
vec3 c=h<.84?${glsl('#e9e3f2')}:h<.9?${glsl('#f3d9e6')}:h<.95?${glsl('#d9e8e2')}:${glsl('#f1e6cd')};float rad=step(.5,fract(q.y*2.4))*step(.3,h3(vec3(k,m,n+20.)))*(1.-smoothstep(.1,.16,abs(fract(s)-.5)));c=mix(c,c*.72,rad*.7);
f=mix(f,f*.62,smoothstep(.0,.05,min(fract(s+.16),1.-fract(s+.16))-.1)*step(.42,h)*.5);f=mix(f,c*(.66+.11*n),in1);djup=max(djup,in1);}
diffuseColor.rgb=mix(f,f*vec3(.86,.84,1.02),.6)*.72;}`);

/** Glansen från det som är tänt, på remsorna runt om. Allt i ett ritanrop. */
function glansen(antal: number) {
  const g = new THREE.PlaneGeometry(1, 1).rotateX(-P / 2), ljus = new THREE.InstancedBufferAttribute(new Float32Array(antal * 3), 3).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('ljus', ljus);
  const m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute vec3 ljus;varying vec2 vP;varying vec3 vL;void main(){vP=uv*2.-1.;vL=ljus;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 vP;varying vec3 vL;void main(){vec2 q=max(abs(vP)-vec2(.3),0.)/.7;float a=max(0.,1.-length(q));vec3 f=vL*a*a;if(max(f.r,f.b)<.004)discard;gl_FragColor=vec4(f,1.);
#include <colorspace_fragment>
}`,
  }), antal);
  m.frustumCulled = false;
  m.renderOrder = 3;
  return { m, ljus };
}
const farg = { skall: new THREE.Color(VEMFARG.skall), klibb: new THREE.Color(VEMFARG.klibb), vit: new THREE.Color('#ffe9c4') };

/** Rutan på skärmen: varje tangent skriver en tass i sin färg, och sist kommer pilen från Enter. När den är nere lyser hela rutan. */
const rutan = (u: Record<string, { value: unknown }>) => malatMaterial('kontorsskarmen', `
{vec2 p=vec2(vQ.x,vQ.y-${(RUTA.y + RUTA.h / 2).toFixed(2)});vec3 f=mix(${glsl('#20284e')},${glsl('#2e3a6e')},smoothstep(-3.5,3.5,p.y+.6*sin(p.x*.6+tid*.3)));
f=mix(f,${glsl('#3d4b85')},(1.-smoothstep(.02,.05,abs(fract(p.y*.55)-.5)))*.35);f=mix(f,mix(${glsl('#5fd0c0')},${glsl('#ffe08a')},smoothstep(-4.,4.,p.x+p.y+1.5*sin(tid*.8+p.x*.5))),klart);
float L=0.;
for(int i=0;i<16;i++){float n=float(i),t=skrivet[i];vec2 c=vec2((mod(n,8.)-3.5)*1.04,n<8.?1.55:-.35)+vec2(0.,.22*sin(3.1416*min(t,1.))*step(t,.999));vec2 q=(p-c)/max(.001,min(1.,t*1.25)*(1.+.25*sin(3.1416*min(t,1.))));
float d=length(q*vec2(.92,1.05)+vec2(0.,.12))-.2;d=min(d,length(q-vec2(-.29,.05))-.085);d=min(d,length(q-vec2(-.11,.2))-.095);d=min(d,length(q-vec2(.11,.2))-.095);d=min(d,length(q-vec2(.29,.05))-.085);
float m=(1.-smoothstep(-.01,.02,d))*step(.02,t);vec3 k=mod(n,2.)<.5?${glsl('#6fbcff')}:${glsl('#ffc83f')};f=mix(f,mix(k,vec3(1.),klart*.55),m);L=max(L,m);}
vec2 q=p-vec2(0.,-2.35);float d=max(abs(q.x)-1.1,abs(q.y)-.07);d=min(d,max(abs(q.x-1.03)-.07,abs(q.y-.4)-.42));d=min(d,max(q.x+.8,abs(q.y)-(q.x+1.4)*.75));float m=(1.-smoothstep(-.01,.02,d))*(.28+.72*pil);f=mix(f,vec3(1.,.97,.88),m);
// Skrivmärket, som väntar på nästa tass.
float mk=(1.-smoothstep(.05,.07,abs(p.x-(mod(marke,8.)-3.5)*1.04+.42)))*(1.-smoothstep(.36,.39,abs(p.y-(marke<8.?1.55:-.35))))*step(marke,15.5)*smoothstep(-.2,.2,sin(tid*4.));f=mix(f,vec3(1.),mk*.9);
diffuseColor.rgb=f;totalEmissiveRadiance+=f*(.5+.35*max(L,m)+.25*klart);}`, { huvud: 'uniform float skrivet[16],klart,pil,marke;\n', uniformer: u });

export function tangenterna({ vy, pensel, k, liten }: Scen): Del {
  const T = k.tangent, vem = (i: number): Vem => (i === liten ? 'skall' : 'klibb'), lys = { value: Array<number>(DELAR).fill(0) };
  const material = malatMaterial('tangenterna', `{vec3 c=diffuseColor.rgb;float g=dot(c,vec3(.3,.5,.2));diffuseColor.rgb=mix(mix(vec3(g)*vec3(.8,.84,1.1),c,.4)*.5,c,min(vL,1.));totalEmissiveRadiance+=c*vL*.36;}`, { huvud: 'varying float vL;\n', uniformer: { lys }, horn: [`uniform float lys[${DELAR}];varying float vL;\n`, 'vL=lys[int(skinIndex.x+.5)];'] });
  const sam = new Samling(0.05);
  let antal = 0;
  /** En rörlig del och numret på dess ljus. */
  const del = (form: G[], x: number, y: number, z: number, ljus = 0) => { lys.value[antal] = ljus; return { led: sam.lagg(vy, medKant(form), x, y, z), nr: antal++ }; };

  // ---------- Lådan runt om: remsorna, kanten och de vanliga tangenterna på sidorna ----------
  const yta = new THREE.Mesh(farga(new THREE.PlaneGeometry(11.6, LANGD + 0.3).rotateX(-P / 2).toNonIndexed(), '#ffffff'), remsorna());
  yta.receiveShadow = true;
  yta.position.set(0, GROPEN.yta, MITT);
  vy.rot.add(yta);
  vy.bitar.push({ g: yta, z: MITT, d: LANGD });
  for (const z of [GROPEN.z0 + 0.1, GROPEN.z1 - 0.1]) pensel.stort(z, pa(lada(11.6, 0.5, 0.5, HOLJE, 0.12), 0, -0.2, z));
  const RADEN = LANGD / 14;
  for (const s of [-1, 1]) for (let n = 0; n < 14; n++) {
    const z = GROPEN.z0 - RADEN * (n + 0.5), kant = 5.6;
    pensel.stort(z, pa(lada(8.3, 2.2, RADEN + 0.02, HOLJE, 0.02), s * (kant + 4.15), -0.2, z), pa(lada(0.34, 0.3, RADEN + 0.02, '#6a75a8', 0.04), s * (kant + 0.17), 0.95, z));
    for (let j = 0; j < 3; j++) {
      const r = slump(n * 3 + j, s + 5), b = 2.15, f = r > 0.86 ? '#a9668a' : r > 0.7 ? '#7f88b4' : r > 0.35 ? '#5c6694' : '#525c8a';
      pensel.stort(z, pa(kloss(b, 0.6, RADEN - 0.42, f, 0.14), s * (kant + 1.65 + j * 2.5), 1.18 - r * 0.12, z), kantad(pa(brada(b * 0.74, 0.03, (RADEN - 0.42) * 0.72, '#737daa'), s * (kant + 1.65 + j * 2.5), 1.5 - r * 0.12, z), 0));
    }
  }

  // ---------- Tangenterna, var och en på sin fjäder, och sladden som ljuset kommer i ----------
  const p = new THREE.Vector3();
  const sladden = (fran: { x: number; z: number }, till: { x: number; z: number }, w: Vem, fro: number) => {
    const dx = till.x - fran.x, dz = till.z - fran.z, l = Math.hypot(dx, dz), ut = (slump(fro, 3) - 0.5) * 1.3, y = GROPEN.yta + 0.05, q: V3[] = [[fran.x, y - 0.25, fran.z], ...[0.3, 0.68].map((f, j): V3 => [fran.x + dx * f + (-dz / l) * ut * (j ? -0.7 : 1), y + 0.05, fran.z + dz * f + (dx / l) * ut * (j ? -0.7 : 1)]), [till.x, y - 0.25, till.z]];
    return { ...del([kantad(ror(q.map(([x, a, z]): V3 => [x, a, z - fran.z]), 0.1, VEMFARG[w], 18, 6), 0.7)], 0, 0, fran.z), vag: new THREE.CatmullRomCurve3(q.map((v) => new THREE.Vector3(...v))), prick: del([kantad(boll(0.24, LJUS[w], 10), 0.5)], fran.x, -4, fran.z, 1.6), sist: 0, tid: 9 };
  };
  const fjadern = (r: number): G[] => medKant([pa(cyl(r, r * 1.15, 1.5, '#e9e4f2', 14), 0, -0.75, 0), kantad(pa(ring(r * 1.5, 0.06, K.metall, P * 2, [5, 18]), 0, -0.3, 0, [P / 2, 0, 0]), 0.5)]);
  const bilder = T.knappar.map((q, n) => {
    const w = vem(q.i), van = q.i ? 0 : 1, fore = q.steg === 1 ? null : q.steg === T.mitten + 1 ? { x: T.egen(van, q.steg)!.x * 0.8, z: MELLANSLAG.z - MELLANSLAG.d / 2 + 0.2 } : T.egen(van, q.steg - 1)!;
    return { q, w, ...del([...hatt(q.b, q.d, VEMFARG[w], LJUS[w]), kantad(pa(tassmarke(w, 1.25), 0, 0.012, 0.05), 0)], q.x, q.topp, q.z), stam: sam.lagg(vy, fjadern(0.3), q.x, -1, q.z), stamnr: antal++, sladd: fore && sladden(fore, q, w, n) };
  });
  const E = ENTER, halva = (s: number, w: Vem): G[] => hatt(E.b / 2 - 0.02, E.d, VEMFARG[w], LJUS[w]).map((g) => pa(g, (s * E.b) / 4, 0, 0));
  const enter = del([...halva(1, 'skall'), ...halva(-1, 'klibb'), ...(['skall', 'klibb'] as const).map((w, i) => kantad(pa(tassmarke(w, 1.35), i ? -1.4 : 1.4, 0.014, 0.55), 0)), pa(pilen(KRAM), 0.1, 0.03, -0.95), pa(spetsen(KRAM), -0.85, 0.03, -0.65)], E.x, SLACKT, E.z), ben = [-2, 2].map((x) => ({ x, led: sam.lagg(vy, fjadern(0.4), x, -1, E.z), nr: antal++ }));
  const tillEnter = ([0, 1] as const).map((i) => sladden(T.egen(i, T.sist - 1)!, { x: i === liten ? 1.6 : -1.6, z: E.z + 0.6 }, vem(i), 60 + i));
  const M = MELLANSLAG, mellan = del([...hatt(M.b, M.d, '#efe3cd', '#fff6e4'), kantad(pa(lada(2.6, 0.03, 0.22, '#c9b48f', 0.01), 0, 0.02, 0), 0)], M.x, M.topp, M.z, 0.5);
  for (const x of [-3, 0, 3]) (sam.lagg(vy, fjadern(0.36), x, M.topp - 0.3, M.z), antal++);
  if (antal > DELAR) throw new Error('För många delar på tangentbordet');
  sam.bygg(vy, MITT, LANGD, { material, kontur: (b) => kontur(b), iris: { value: new THREE.Vector4(0, 0, 0, 0) } });
  const glans = glansen(bilder.length + 3), o = new THREE.Object3D();
  vy.rot.add(glans.m);
  vy.bitar.push({ g: glans.m, z: MITT, d: LANGD });

  // ---------- Skärmen: den står på sin fot och fäller sig bakåt ----------
  const u = { skrivet: { value: Array<number>(16).fill(0) }, klart: { value: 0 }, pil: { value: 0 }, marke: { value: 0 } }, S = SKARMEN;
  const skarm = lagg(vy, [pa(lada(S.b, S.h, 0.5, MORK, 0.2), 0, S.h / 2, -0.27), ...[-1, 1].map((s) => pa(lada(0.36, S.h, 0.1, '#6a75a8', 0.04), s * (S.b / 2 - 0.18), S.h / 2, -0.04)), pa(lada(S.b, 0.42, 0.1, '#6a75a8', 0.04), 0, 0.21, -0.04), pa(lada(S.b, 0.42, 0.1, '#6a75a8', 0.04), 0, S.h - 0.21, -0.04), pa(boll(0.09, K.mint, 10), 3.9, 0.21, 0)], 0, ENTER.nere - 0.01, S.z, { d: S.h * 2 + 2 });
  const bild = new THREE.Mesh(farga(new THREE.PlaneGeometry(RUTA.b, RUTA.h).translate(0, RUTA.y + RUTA.h / 2, -0.012), '#ffffff'), rutan(u));
  bild.receiveShadow = true;
  skarm.add(bild);
  pensel.stort(S.z, pa(cyl(0.22, 0.22, S.b - 0.6, HOLJE, 16), 0, -0.24, S.z + 0.06, [0, 0, P / 2]), ...[-1, 1].map((s) => pa(lada(0.8, 1.2, 0.9, MORK, 0.1), s * 3.4, -0.85, S.z - 0.1)));

  let duns = 9;
  const pulsen = (q: ReturnType<typeof sladden> | null, upp: number, dt: number) => {
    if (!q) return;
    // Ljuset åker genom sladden när vännen landar, och sedan är den svagt tänd.
    if (upp > 0.02 && q.sist <= 0.02) q.tid = 0;
    q.sist = upp;
    q.tid += dt;
    const t = q.tid / 0.26;
    q.prick.led.visible = t < 1;
    if (t < 1) q.prick.led.position.copy(q.vag.getPoint(t, p));
    lys.value[q.nr] = 0.12 + 0.5 * upp;
  };
  const satt = (n: number, x: number, z: number, b: number, d: number, f: THREE.Color, styrka: number) => {
    o.position.set(x, GROPEN.yta + 0.03, z); o.scale.set(b + 2.6, 1, d + 2.6); o.updateMatrix();
    glans.m.setMatrixAt(n, o.matrix);
    glans.ljus.setXYZ(n, f.r * styrka, f.g * styrka, f.b * styrka);
  };
  const ljuset = (q: Tangent, t: number) => {
    const slut = q.trott >= 1 ? 0 : 1 - 0.7 * q.trott * q.trott, nasta = T.nu && q.steg === T.natt[q.i] + 1 ? 0.16 * (0.5 + 0.5 * sin(t * 4)) : 0;
    return q.upp * slut * (0.8 + nasta) + 0.75 * max(0, 1 - q.landad / 0.35) * +(q.trott < 1);
  };
  return {
    rita(_b, t, dt) {
      if (!nara(vy, GROPEN.z0, GROPEN.z1, 46, 24)) return;
      const klart = mjuk(T.klar ? T.sedan : 0, 0, 0.5);
      bilder.forEach(({ q, w, led, nr, stam, stamnr, sladd }, n) => {
        const oro = T.klar ? 0 : klam((q.trott - 0.5) / 0.5) * +(q.trott < 1), l = ljuset(q, t);
        led.position.set(q.x + sin(t * 31 + n) * 0.022 * oro, q.y, q.z);
        led.rotation.z = sin(t * 27 + n) * 0.012 * oro;
        stam.position.set(q.x, q.y - TJOCK + 0.14, q.z);
        lys.value[nr] = l;
        lys.value[stamnr] = 0.3 * l;
        pulsen(sladd, q.upp, dt);
        satt(n, q.x, q.z, q.b, q.d, farg[w], 0.42 * min(1.3, l));
      });
      // Enter kommer upp ur remsorna när båda är framme vid den.
      const e = T.enter, upp = mjuk(e.upp), y = SLACKT + (E.topp - SLACKT) * upp - (E.topp - E.nere) * e.ner * upp, l = upp * (0.72 + 0.14 * sin(t * 4) * +!T.klar) + 0.5 * klart * max(0, 1 - T.sedan / 1.2);
      enter.led.position.y = y;
      lys.value[enter.nr] = l;
      ben.forEach((q) => { q.led.position.set(q.x, y - TJOCK + 0.14, E.z); lys.value[q.nr] = 0.3 * l; });
      tillEnter.forEach((q) => pulsen(q, e.upp, dt));
      satt(bilder.length, 1.65, E.z, 3, E.d, farg.skall, 0.4 * l);
      satt(bilder.length + 1, -1.65, E.z, 3, E.d, farg.klibb, 0.4 * l);
      satt(bilder.length + 2, 0, M.z, M.b, M.d, farg.vit, 0.16);
      lys.value[mellan.nr] = 0.42;
      glans.m.instanceMatrix.needsUpdate = glans.ljus.needsUpdate = true;
      // Tassarna skrivs på skärmen i den ordning tangenterna ligger.
      let skrivna = 0;
      bilder.forEach(({ q }, n) => { const pa_ = T.natt[q.i] >= q.steg; if (pa_) skrivna++; u.skrivet.value[n] = klam(u.skrivet.value[n] + (pa_ ? dt / 0.35 : -dt / 0.25)); });
      u.marke.value = skrivna;
      u.klart.value = klart;
      u.pil.value = mot(u.pil.value, T.klar ? 1 : e.ner, 14, dt);
      // Den gungar till när den slår i golvet.
      duns += dt;
      skarm.rotation.x = (-T.fall * P) / 2 + (duns < 0.5 ? sin((duns / 0.5) * P) * 0.035 * (1 - duns / 0.5) : 0);
    },
    handelse(_v, h) {
      const w = h.hund === undefined ? null : vem(h.hund);
      if (h.typ === 'kontor:tangent') vy.puff(h.x, h.y + 0.05, h.z, LJUS[w!], 7, 2.2);
      if (h.typ === 'kontor:remsor') for (const [c, n] of [['#efeaf8', 14], ['#ffd9e4', 5], ['#f6e6bd', 5]] as const) vy.puff(h.x, GROPEN.yta + 0.15, h.z, c, n, 3.6);
      if (h.typ === 'kontor:tangentner') vy.puff(h.x, GROPEN.yta + 0.1, h.z, '#d9d3ea', 6, 2);
      if (h.typ === 'kontor:enter') vy.puff(h.x, h.y + 0.05, h.z, LJUS[w!], 8, 2.4);
      if (h.typ === 'kontor:enterupp') for (const x of [-2.4, 0, 2.4]) vy.puff(x, GROPEN.yta + 0.1, h.z + 1.6, '#efeaf8', 7, 3);
      if (h.typ === 'kontor:enterklick') for (const [x, c] of [[-2.2, LJUS.klibb], [0, '#ffffff'], [2.2, LJUS.skall]] as const) vy.puff(x, h.y + 0.1, h.z, c, 14, 4.6);
      if (h.typ === 'kontor:skarmbro') { duns = 0; for (const x of [-4, -1.4, 1.4, 4]) vy.puff(x, 0.15, GROPEN.z1 + 0.2, '#d8d2e6', 8, 3); }
    },
  };
}
