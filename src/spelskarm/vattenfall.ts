import * as THREE from 'three';
import { iSkogen, mjukt } from '../regler/skogen';
import { SKOGEN } from '../varldar/bokskogen';
import { boll, BRUS, dimma, glsl, ihop, lada, malat, pa, sak, slump, tiden } from './former';
import { sten } from './klippor';
import { tassmarke } from './ringar';
import { flyttblock } from './rotter';
import { Handlingsknapp } from './symbol';
import { lys, lysmalat, vaken, type Sken } from './skogsljus';
import { rotform, type P3 } from './skogsform';
import { mjukVag, Strangar } from './strangar';
import type { Pensel, Varldsvy } from './varldsvy';

/** Vattenfallet i klippan, och luckan som stänger av det. På krönet vilar en stock på en stolpe: i den korta änden ligger en tung sten som håller den uppe, i mitten hänger stenluckan över bäcken, och från den långa änden går repet ner till marken. */
/** Så mycket stocken lutar åt var sitt håll, hur långt ut luckan hänger och hur långt den hänger ner, repets topp över marken och den del av repet som hänger nedanför svansen. */
const LUT = 0.29, ARM = 1.5, HANGER = 0.94, STOLPE = 5.32, SVANS = 1.2, SLINGA = 0.55;

export function vattenfallet(vy: Varldsvy, ljus: Sken, { stort }: Pensel) {
  const { x, z, b, ben, rep } = SKOGEN.fall, s = iSkogen(vy.v), B = 26, H = 34, u = { tid: tiden, slut: { value: 0 }, nytt: { value: 0 }, guldet: { value: 1 }, dn: dimma.nara, dl: dimma.langt, df: dimma.farg };
  // ---------- Vattnet ----------
  // Längs taket, över kanten och ner i den lilla dammen.
  const LUCKZ = z - 0.75, profil = mjukVag([[0, 4.2, -3.9], [0, 4.17, -1.6], [0, 4.12, -0.2], [0, 3.85, 0.24], [0, 3, 0.4], [0, 1.6, 0.52], [0, 0.02, 0.62]], H + 1), pos: number[] = [], vag: number[] = [], index: number[] = [];
  let l = 0, luckan = 0;
  profil.forEach(([, y, dz], i) => {
    if (i) l += Math.hypot(y - profil[i - 1][1], dz - profil[i - 1][2]);
    if (z + dz < LUCKZ) luckan = l;
    for (let k = 0; k <= B; k++) {
      const q = (k / B) * 2 - 1, bred = (b / 2) * (i < 6 ? 0.72 + i * 0.045 : 1.08) + 0.05 * Math.sin(i * 0.7 + Math.sign(q) * 2);
      pos.push(x + q * bred, y + (i < 9 ? 0.05 * Math.cos(q * 1.57) : 0), z + dz + 0.1 * Math.cos(q * 5));
      vag.push(q, l);
      if (i && k) { const n = i * (B + 1) + k; index.push(n - B - 2, n - 1, n - B - 1, n - B - 1, n - 1, n); }
    }
  });
  const yta = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).setAttribute('vag', new THREE.Float32BufferAttribute(vag, 2)).setIndex(index), new THREE.ShaderMaterial({
    transparent: true, side: THREE.DoubleSide, uniforms: u,
    vertexShader: 'attribute vec2 vag;varying vec2 vV;varying float vD;void main(){vV=vag;vec4 mv=modelViewMatrix*vec4(position,1.);vD=-mv.z;gl_Position=projectionMatrix*mv;}',
    // Ovanför luckan står vattnet kvar. Nedanför tar det slut uppifrån och ner, i trasiga strimmor, och kommer tillbaka på samma sätt. Mitt i är det tunnare, så att man ser vad som ligger där inne.
    fragmentShader: `${BRUS}uniform float tid,slut,nytt,guldet,dn,dl;uniform vec3 df;varying vec2 vV;varying float vD;
void main(){const float L=${luckan.toFixed(2)},E=${l.toFixed(2)};float y=vV.y-tid*5.6,s1=n3(vec3(vV.x*4.2,y*.42,1.)),s2=n3(vec3(vV.x*10.,y*.9,4.)),strimma=s1*.62+s2*.38,nere=vV.y-L+(s2-.5)*1.5+(s1-.5)*1.1,langd=E-L+1.4;
bool gammalt=nere>slut*langd-.02||slut<=0.,farskt=nytt>0.&&nere<nytt*langd;if(vV.y>L&&!gammalt&&!farskt)discard;
float kant=smoothstep(1.,.84,abs(vV.x)+(n3(vec3(vV.x*2.,y*.8,9.))-.5)*.24),skum=smoothstep(E-1.35,E-.15,vV.y+strimma*.9),kronan=1.-smoothstep(.0,.5,abs(vV.y-L-.95));
vec3 f=mix(${glsl('#1b8ea6')},${glsl('#58d6dc')},smoothstep(.36,.54,strimma));f=mix(f,${glsl('#e9fdff')},max(smoothstep(.58,.66,strimma),max(skum,kronan*.55)));
float glugg=(1.-smoothstep(.45,.85,abs(vV.x)))*smoothstep(E-2.6,E-1.7,vV.y)*(1.-smoothstep(E-.7,E-.2,vV.y)),a=kant*mix(.94,mix(.12,.66,smoothstep(.47,.62,strimma)),glugg);
f=mix(f,${glsl('#ffe08a')},guldet*glugg*.5*(1.-smoothstep(.1,.62,length(vec2(vV.x,(vV.y-E+1.55)*.8)))));
gl_FragColor=vec4(mix(f,df,.8*smoothstep(dn,dl,vD)),a);
#include <colorspace_fragment>
}`,
  }));
  yta.renderOrder = 3;
  // Dammen nedanför: ringar som breder ut sig så länge det faller vatten i den.
  const flod = { value: 1 }, damm = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2).scale(1.85, 1, 1), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { ...u, flod }, polygonOffset: true, polygonOffsetFactor: -2,
    vertexShader: 'varying vec2 vP;varying float vD;void main(){vP=position.xz/vec2(1.85,1.);vec4 mv=modelViewMatrix*vec4(position,1.);vD=-mv.z;gl_Position=projectionMatrix*mv;}',
    fragmentShader: `${BRUS}uniform float tid,flod,dn,dl;uniform vec3 df;varying vec2 vP;varying float vD;
void main(){float b=n3(vec3(vP*2.6,2.))-.5,r=length(vP)+b*.2;if(r>.95)discard;float d=length((vP-vec2(0.,-.45))*vec2(1.,.8))+b*.12,ring=smoothstep(.62,.8,sin(d*17.-tid*7.))*(1.-smoothstep(.2,1.,d))*flod,skum=flod*(1.-smoothstep(.18,.5,d+b*.4));
vec3 f=mix(${glsl('#1f6f86')},${glsl('#e6fbfd')},max(ring,skum));f=mix(f,${glsl('#25404a')},smoothstep(.86,.93,r)*.6);
gl_FragColor=vec4(mix(f,df,smoothstep(dn,dl,vD)),.88);
#include <colorspace_fragment>
}`,
  }));
  damm.position.set(x, 0.02, z + 1.05);
  // Dropparna från takkanten när det är torrt.
  const DROPPAR = 9, droppar = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 8, 6).scale(1, 1.7, 1), new THREE.MeshBasicMaterial({ color: '#b6f3f7' }), DROPPAR), M = new THREE.Matrix4();
  droppar.frustumCulled = false;
  const g = new THREE.Group();
  g.add(damm, yta, droppar);
  vy.rot.add(g);
  vy.bitar.push({ g, z, d: 5 });
  const kalla = ljus.ny({ x, y: 1.6, z: z + 0.9, golv: 0.01, r: 3.6, gloria: 2.6, farg: '#4fd3e0', lampa: 7 }), guld = ljus.ny({ x, y: 0.9, z: z - 1, golv: 0.02, r: 1.3, gloria: 1.5, farg: '#ffcf5a', lampa: 5 });

  // ---------- Luckan ----------
  // Stocken ligger snett över krönet, så att repet hamnar bredvid fallet.
  const dx = rep.x - x, dz = rep.z - LUCKZ, d = Math.hypot(dx, dz), ax = dx / d, az = dz / d, px = x - ax * ARM, pz = LUCKZ - az * ARM, LANG = ARM + d, TOPP = 4.08;
  // Stolpen är en klyka, och på var sida om bäcken står en sten med ett spår för luckan.
  for (const k of [-1, 1]) stort(z, rotform([[px + az * k * 0.42, TOPP - 0.35, pz - ax * k * 0.42], [px + az * k * 0.3, TOPP + 0.6, pz - ax * k * 0.3], [px + az * k * 0.24, STOLPE + 0.34, pz - ax * k * 0.24]], (t) => 0.2 - 0.08 * t, { n: 7, fro: 310 + k }));
  for (const k of [-1, 1]) stort(z, flyttblock(0.42, 0.62, 0.62, 33 + k, '#8494a2').translate(x + k * 1.2, TOPP - 0.12, LUCKZ));
  const REP = '#d9b98a', band = (l: number, r: number) => pa(new THREE.CylinderGeometry(r, r, 0.3, 12), l, 0, 0, [0, 0, Math.PI / 2]);
  const malad = (q: THREE.BufferGeometry, f: string) => { const c = new THREE.Color(f).toArray(), e = q.index ? q.toNonIndexed() : q, n = e.attributes.position.count; e.deleteAttribute('uv'); return e.setAttribute('color', new THREE.BufferAttribute(Float32Array.from({ length: n * 3 }, (_, i) => c[i % 3]), 3)); };
  const stock = sak(ihop([
    rotform([[-1.75, 0, 0], [-0.6, 0.03, 0], [ARM, 0, 0], [LANG * 0.7, 0.04, 0], [LANG + 0.14, 0, 0]], (t) => 0.2 - 0.075 * t, { n: 18, sidor: 9, fro: 320, ton: '#b99a78', mossa: 0.2 }),
    // Motvikten: en sten i en slinga av rep.
    pa(sten(0.52, 5, '#93a2ad'), -1.55, -0.55, 0, [0.2, 0.6, 0], [1, 0.95, 0.9]), malad(band(-1.55, 0.225), REP), malad(band(LANG - 0.02, 0.16), REP), malad(band(ARM, 0.2), REP),
  ]), 0.04);
  stock.position.set(px, STOLPE, pz);
  stock.rotation.order = 'YZX';
  const vrid = Math.atan2(-az, ax);
  // Själva luckan: en tjock häll i två rep.
  const hall = sak(ihop([pa(lada(1.9, 0.74, 0.24, '#a3b0ba'), 0, -HANGER + 0.37, 0), pa(sten(0.2, 3, '#8f9eaa'), 0.55, -HANGER + 0.5, 0.1, [0, 0, 0], [1, 1, 0.5]), pa(sten(0.15, 4, '#b9c5cd'), -0.5, -HANGER + 0.28, 0.11, [0, 0, 0], [1.3, 1, 0.5]), ...[-0.45, 0.45].map((k) => malad(pa(new THREE.CylinderGeometry(0.045, 0.045, 0.42, 7), k * 0.6, -0.1, 0, [0, 0, k * 0.9]), REP))]), 0.04);
  const rorligt = new THREE.Group();
  rorligt.add(stock, hall);
  vy.rot.add(rorligt);
  vy.bitar.push({ g: rorligt, z, d: 5 });

  const N = 26, tross = new Strangar(vy, 2, N, 7, (_k, i, j) => new THREE.Color((i + j) % 2 ? '#e8cfa6' : REP), { kant: 0.03 }), ande: P3 = [rep.x, SVANS - SLINGA, rep.z];
  const tofs = sak(malad(boll(0.15, REP, 9).scale(1, 0.9, 1), '#f0cf96'), 0.03, malat);
  rorligt.add(tofs);
  vy.grepp.set(rep.id, () => ({ p: [rep.x, SVANS - 0.3 * o, rep.z], r: 0.1, ut: 0.42 }));
  const hallring = vy.ring(0.8, 'klibb', 'hall', rep.x, 0.05, rep.z), knapp = new Handlingsknapp('klibb', 0.75), tass = vy.lagg(new THREE.Mesh(vaken(lys(tassmarke('skall', 1.5), 0), 0), lysmalat), x, 0.05, z + 2.6);
  vy.lagg(knapp.g, rep.x, 2.6, rep.z);
  let o = 0, fart = 0;
  vy.uppdatera.push((t, dt) => {
    const f = s.fall, drar = vy.v.hundar.some((h) => h.fast === rep.id), taget = vy.v.ben.has(ben), k = vy.lockar(rep.x, rep.z, 6, (q) => q.formaga === 'klibb'), q = Math.min(dt, 0.03);
    // Luckan slår i botten, och stocken gungar till när repet släpps.
    fart += ((mjukt(f.lucka) - o) * 190 - fart * 15) * q;
    o = Math.min(1.02, o + fart * q);
    const v = LUT * (1 - 2 * o) + (k && !drar && !taget ? 0.02 * Math.sin(t * 5) : 0), topp: P3 = [px + ax * Math.cos(v) * LANG, STOLPE + Math.sin(v) * LANG, pz + az * Math.cos(v) * LANG];
    stock.rotation.set(0, vrid, v);
    hall.position.set(px + ax * Math.cos(v) * ARM, STOLPE + Math.sin(v) * ARM - 0.12, pz + az * Math.cos(v) * ARM);
    // Repet är lika långt hela tiden. Det som har dragits ner ligger i en ring på marken.
    const svans = SVANS - 0.3 * o, bris = (1 - o) * 0.05 * Math.sin(t * 1.3);
    tross.satt(0, Array.from({ length: N }, (_, i): P3 => { const h = i / (N - 1), bukt = Math.sin(h * Math.PI) * bris; return [topp[0] + (rep.x - topp[0]) * h + bukt, topp[1] - 0.1 + (svans - topp[1] + 0.1) * h, topp[2] + (rep.z - topp[2]) * h]; }), () => 0.052);
    const langd = SLINGA + (STOLPE + Math.sin(LUT) * LANG - topp[1]) - 0.3 * o, fritt = svans - 0.06;
    let slut: P3 = ande;
    tross.satt(1, Array.from({ length: N }, (_, i): P3 => {
      const m = (i / (N - 1)) * langd, pm = Math.max(0, m - fritt), a = pm / 0.34 + 0.6, r = Math.min(0.34, pm * 0.7) - pm * 0.03;
      return (slut = [rep.x + bris * 2 * m + Math.cos(a) * r, pm ? 0.06 + pm * 0.012 : svans - m, rep.z + Math.sin(a) * r]);
    }), () => 0.052);
    tross.klart();
    [ande[0], ande[1], ande[2]] = slut;
    tofs.position.set(...ande);

    u.slut.value = f.sinat * 1.02;
    u.nytt.value = f.nytt;
    flod.value += (f.flod - flod.value) * Math.min(1, dt * 5);
    kalla.styrka = 0.18 + 0.5 * flod.value;
    // Guldet glimmar genom vattnet, så att det syns att något ligger där.
    guld.styrka = taget ? 0 : 0.75 + 0.1 * Math.sin(t * 2.2);
    u.guldet.value = taget ? 0 : 1;
    droppar.visible = f.sinat > 0.5 && !f.nytt;
    if (droppar.visible) {
      for (let i = 0; i < DROPPAR; i++) { const tid = 0.55 + slump(i, 41) * 0.5, p = ((t + slump(i, 40)) / tid) % 1.6, y = 3.9 - 3.9 * Math.min(1, p) ** 2; droppar.setMatrixAt(i, M.makeScale(+(p < 1), +(p < 1), +(p < 1)).setPosition(x + (slump(i, 42) - 0.5) * 2.1, y, z + 0.3 + slump(i, 43) * 0.25)); }
      droppar.instanceMatrix.needsUpdate = true;
    }
    tass.visible = !taget && !vy.film && f.forsar;
    hallring.rita(t, dt, { visa: !taget, nara: k, haller: drar });
    knapp.rita(t, dt, !taget && !drar && k, true);
    if (Math.random() < dt * 20 * flod.value) vy.puff(x + (Math.random() - 0.5) * 2.4, 0.3, z + 0.95, '#dffbff', 1, 2.1);
  });
  return { plats: () => [ande[0], ande[1], ande[2]] as const, lockar: () => !vy.v.ben.has(ben) && vy.lockar(rep.x, rep.z, 6, (q) => q.formaga === 'klibb'), tand: () => !vy.v.ben.has(ben) };
}
