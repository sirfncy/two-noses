import * as THREE from 'three';
import { INST } from '../installningar';
import type { Drakplan, Stromlage } from '../regler/draken';
import type { Havet } from '../regler/havet';
import type { Bubblor } from './bubblor';
import { boll, BRUS, cyl, dimma, ihop, lada, pa, ring, slump } from './former';
import { Flock, type Havspensel } from './havsfarg';
import { sten } from './klippor';
import { BERG, hjarnkorall, sjogras } from './korall';
import { nosform } from './revform';
import { VEMFARG } from './ringar';
import type { Sandmoln } from './sandmoln';
import { Slang } from './slang';
import { Handlingsknapp } from './symbol';
import { Startmarke } from './vagvisare';
import type { Varldsvy } from './varldsvy';
import { bjalke, MASSING, TRA } from './virke';

const P = Math.PI, { sin, cos, min, max } = Math, D = INST.hav.drake;
const klam = (v: number, a = 0, b = 1) => max(a, min(b, v)), mjuk = (v: number) => { const q = klam(v); return q * q * (3 - 2 * q); };
/** Hålet i klippan och luckan framför det, i meter. Regeln är bjälken som pinnarna sitter i. */
const HAL = { y: 1.3, r: 1.2 }, LUCKA = { x: 0.3, b: 2.7, h: 2.5, upp: 2.3, regel: 2.42 }, PINNE = 0.62;
/** Mitten på bräda k av n, tvärs över hålet. */
const brada = (k: number, n: number) => ((k + 0.5) / n - 0.5) * LUCKA.b;

/** Det som står still: klippan med hålet, ramen till luckan och stenen att hålla i. */
export function drakberg(pensel: Havspensel, p: Drakplan) {
  p.strommar.forEach(({ hal, sten: s }, n) => {
    const vrid = (g: THREE.BufferGeometry) => pa(g, hal.x, 0, hal.z, [0, -p.vinkel, 0]), z = LUCKA.b / 2 + 0.16, x = LUCKA.x;
    pensel.stort(hal.z, nosform(hal.x, HAL.y, hal.z, HAL.r));
    // Mörkret inne i hålet.
    pensel.smatt(hal.z, vrid(pa(cyl(HAL.r * 1.04, HAL.r * 1.04, 0.05, '#1d2f5c', 26), -0.35, HAL.y, 0, [0, 0, P / 2])));
    pensel.stort(hal.z, ...[
      bjalke([x, -0.2, -z], [x, 5.1, -z], 0.17), bjalke([x, -0.2, z], [x, 5.1, z], 0.17), bjalke([x, 4.95, -z - 0.35], [x, 5.02, z + 0.35], 0.18),
      bjalke([x + 0.26, LUCKA.regel, -z - 0.1], [x + 0.26, LUCKA.regel, z + 0.1], 0.11), ...[-z, z].map((q) => pa(cyl(0.12, 0.12, 0.42, MASSING, 10), x + 0.1, LUCKA.regel, q, [0, 0, P / 2])),
    ].map(vrid));
    // Stenen är smal på mitten, så att svansen får grepp, med ett gult band runt om: det är den stora som håller i den.
    const r = D.sten;
    pensel.stort(s.z, pa(sten(1, n + 40, BERG[n]), s.x, 0.16, s.z, [0, n, 0], [r * 1.45, 0.42, r * 1.45]), pa(cyl(r * 0.78, r * 1.02, 1.05, BERG[(n + 1) % 4], 18), s.x, 0.6, s.z), pa(sten(1, n + 50, BERG[n]), s.x, 1.14, s.z, [0, n * 2, 0], [r * 1.3, 0.34, r * 1.3]),
      pa(ring(r * 0.86, 0.13, VEMFARG.klibb), s.x, 0.62, s.z, [P / 2, 0, 0]), pa(hjarnkorall(0.17, '#ff8fc0', n + 9), s.x - 0.12, 1.36, s.z - 0.1));
  });
}

/** Strimmor som far med strömmarna, och skenet på botten som visar precis var det strömmar. */
function vattnet(p: Drakplan) {
  const antal = p.strommar.length, N = 64, L = 22.5, form = new THREE.SphereGeometry(0.5, 7, 4), s = new THREE.InstancedBufferAttribute(new Float32Array(antal * N * 4), 4), nr = new THREE.InstancedBufferAttribute(new Float32Array(antal * N), 1);
  for (let i = 0; i < antal * N; i++) s.setXYZW(i, slump(i, 11), slump(i, 12), slump(i, 13), slump(i, 14)), nr.setX(i, i % antal);
  form.setAttribute('s', s).setAttribute('nr', nr);
  const u = { hal: { value: p.strommar.map(({ hal }) => new THREE.Vector2(hal.x + 0.5, hal.z)) }, lage: { value: p.strommar.map(() => new THREE.Vector2()) }, f: { value: new THREE.Vector2(cos(p.vinkel), sin(p.vinkel)) }, dn: dimma.nara, dl: dimma.langt };
  const huvud = `uniform vec2 hal[${antal}],lage[${antal}],f;varying float vA,vD;`, ut = (kod: string) => `${kod}
#include <colorspace_fragment>
}`;
  const strimmor = new THREE.InstancedMesh(form, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: u,
    vertexShader: `${huvud}attribute vec4 s;attribute float nr;varying vec3 vN;
void main(){int k=int(nr+.5);vec2 h=hal[k],q=lage[k];float d=mod(s.x*${L.toFixed(1)}+q.y*(.8+.4*s.w),${L.toFixed(1)}),l=.9+s.w*1.5,vid=mix(.55,1.,smoothstep(0.,4.,d));
float t=(s.y-.5)*${(D.bredd * 2 - 0.1).toFixed(2)}*vid+position.z*.085+sin(d*.9+s.x*40.)*.09,e=d+position.x*l*2.;
vec2 v=h+f*e+vec2(-f.y,f.x)*t;vec4 mv=viewMatrix*vec4(v.x,mix(${HAL.y.toFixed(1)}+(s.z-.5)*2.,.2+s.z*3.5,smoothstep(0.,5.,d))+position.y*.07,v.y,1.);
vD=-mv.z;vN=normal;vA=q.x*(1.-abs(position.x)*1.5)*smoothstep(0.,1.2,d)*(1.-smoothstep(${(L - 4).toFixed(1)},${L.toFixed(1)},d));gl_Position=projectionMatrix*mv;}`,
    fragmentShader: ut('uniform float dn,dl;varying float vA,vD;varying vec3 vN;void main(){float a=vA*.85*(1.-smoothstep(dn,dl,vD))*smoothstep(3.,6.,vD);if(a<.02)discard;gl_FragColor=vec4(mix(vec3(.72,.93,1.),vec3(1.),step(0.,vN.y)),a);'),
  }), antal * N);
  const platta = new THREE.PlaneGeometry(1, 1).rotateX(-P / 2), pnr = new THREE.InstancedBufferAttribute(new Float32Array(p.strommar.map((_, k) => k)), 1);
  platta.setAttribute('nr', pnr);
  const golv = new THREE.InstancedMesh(platta, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: u,
    vertexShader: `${huvud}attribute float nr;varying vec2 vP;varying float vT;
void main(){int k=int(nr+.5);vec2 q=vec2((position.x+.5)*${L.toFixed(1)},position.z*${(D.bredd * 2 + 0.7).toFixed(2)}),v=hal[k]+f*q.x+vec2(-f.y,f.x)*q.y;vP=q;vA=lage[k].x;vT=lage[k].y+nr*17.;vec4 mv=viewMatrix*vec4(v.x,.045,v.y,1.);vD=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: ut(`${BRUS}uniform float dn,dl;varying float vA,vD,vT;varying vec2 vP;void main(){float b=n3(vec3((vP.x-vT)*.55,vP.y*3.2,1.)),kant=1.-smoothstep(${(D.bredd - 0.25).toFixed(2)},${(D.bredd + 0.32).toFixed(2)},abs(vP.y)+(b-.5)*.35),a=vA*kant*(.3+.5*smoothstep(.5,.72,b))*smoothstep(0.,1.,vP.x)*(1.-smoothstep(${(L - 5).toFixed(1)},${L.toFixed(1)},vP.x))*(1.-smoothstep(dn,dl,vD));if(a<.01)discard;gl_FragColor=vec4(mix(vec3(.36,.78,.95),vec3(.93,1.,1.),smoothstep(.55,.75,b)),a);`),
  }), antal);
  strimmor.renderOrder = 3;
  golv.renderOrder = 1;
  strimmor.frustumCulled = golv.frustumCulled = false;
  return { strimmor, golv, u };
}

/** En buskig ruska av tång med ett blått band: den lilla ska bita i den. Den pekar åt +z, dit strömmen för den. */
function ruskform() {
  return ihop([...sjogras(1.15, 7, 9).map((g) => pa(g, 0, 0, 0, [P / 2, 0, 0], [1.5, 1, 1.5])), ...sjogras(0.8, 21, 7).map((g) => pa(g, 0, 0, 0, [P / 2, 0, 0.7], [1.6, 1, 1.6])), pa(boll(0.24, '#5fbf7a', 12), 0, 0, 0, [0, 0, 0], [1, 1, 1.2]), pa(ring(0.24, 0.085, VEMFARG.skall), 0, 0, 0.16)]);
}

/** Strömmarna i bild: vattnet, luckorna med sina pinnar, repen av tång och ruskorna. Svarar med hur mycket den lilla är en drake just nu, 0 till 1, för slangen. */
export function draken(vy: Varldsvy, hav: Havet, bubblor: Bubblor, moln: Sandmoln) {
  const q = hav.revet.draken, svar = { drake: 0 };
  if (!q) return svar;
  const { p } = q, rot = new THREE.Group(), { strimmor, golv, u } = vattnet(p), alla = q.strommar.flatMap((s) => s.p.ruskor.map((_, k) => ({ s, k, n: s.p.ruskor.length }))), A = alla.length;
  vy.rot.add(rot);
  // Repen ligger i ett enda rör, där bitarna mellan dem är borttagna.
  const N = 20, M = 6, ljus = new THREE.Color('#8fd07a'), mork = new THREE.Color('#3f8a5c'), rep = new Slang(N * A, M, (i) => (i % 3 ? mork : ljus), 0.022), geo = (rep.g.children[0] as THREE.Mesh).geometry, index = [...geo.getIndex()!.array];
  geo.setIndex(index.filter((_, i) => Math.floor(i / (6 * M)) % N !== N - 1));
  const mitt = Array.from({ length: N * A }, () => new THREE.Vector3());
  const skivan = ihop([...[0, 1, 2, 3].map((k) => pa(lada(0.1, LUCKA.h - 0.1 * slump(k, 5), 0.24, TRA, 0.03), 0, 0, (k - 1.5) * 0.25)), ...[-0.8, 0.8].map((y) => pa(lada(0.09, 0.2, 0.98, '#7a5236', 0.03), 0.08, y, 0)), pa(ring(0.13, 0.04, MASSING), 0.12, LUCKA.h / 2 - 0.12, 0, [0, P / 2, 0])]);
  const luckor = new Flock(skivan, A, 0.035), pinnar = new Flock(ihop([pa(cyl(0.1, 0.075, 0.95, '#d9a566', 10), 0, 0, 0, [0, 0, P / 2]), pa(boll(0.15, MASSING, 10), 0.46, 0, 0)]), A, 0.03), ruskor = new Flock(ruskform(), A, 0.028);
  rot.add(golv, strimmor, rep.g, luckor.g, pinnar.g, ruskor.g);
  const marke = new Startmarke(vy, 'skall'), bla = new Handlingsknapp('skall', 0.72), gul = new Handlingsknapp('klibb', 0.72), haller = vy.ring(D.sten + 0.85, 'klibb', 'hall', 0, 0.07, 0), skall = vy.ring(0.95, 'skall', 'klick', 0, 0.07, 0);
  vy.rot.add(bla.g, gul.g);
  p.strommar.forEach(({ sten: s }, n) => vy.grepp.set(`drake${n}`, () => ({ p: [s.x, 0.62, s.z], r: D.sten * 0.88, ut: D.sten * 0.9 + 0.1 })));
  const o = new THREE.Object3D(), kurva = new THREE.CatmullRomCurve3(Array.from({ length: 7 }, () => new THREE.Vector3())), lage = alla.map(({ s, k }) => { const [x, z] = q.ruskan(s, k); return new THREE.Vector3(x, s.klar ? 0.16 : D.hojd, z); }), vrid = alla.map(() => 0), fallit = alla.map(({ s }) => s.klar), ur = alla.map(({ s }) => +s.klar), gung = q.strommar.map(() => 0);
  const satt = (flock: Flock, n: number) => (o.updateMatrix(), flock.m.setMatrixAt(n, o.matrix));
  const varld = (s: Stromlage, x: number, y: number, z: number, v = o.position) => v.set(s.p.hal.x + q.f[0] * x + q.n[0] * z, y, s.p.hal.z + q.f[1] * x + q.n[1] * z);
  const pinne = new THREE.Vector3();
  vy.uppdatera.push((t, dt) => {
    const { v } = vy, stor = v.hundar[v.med('klibb')], liten = v.hundar[v.med('skall')], m = (stor.z + liten.z) / 2, z0 = p.strommar[0].hal.z, z1 = p.strommar.at(-1)!.hal.z, nara = m < z0 + 42 && m > z1 - 24, nu = q.nu;
    svar.drake += (+(q.fas !== 'fri') - svar.drake) * min(1, dt * 6);
    rot.visible = nara;
    q.strommar.forEach((s, n) => { const l = u.lage.value[n]; l.x += (s.styrka * (s === nu || s.klar ? 1 : 0.55) - l.x) * min(1, dt * 5); l.y += dt * (3 + 9 * s.styrka); gung[n] = max(0, gung[n] - dt); });
    if (nara) {
      alla.forEach(({ s, k, n }, i) => {
        const tid = s.tagna[k], ute = tid >= 0, u_ = s.p.ruskor[k], sida = (u_.sida < 0 ? -1 : 1) * (0.98 + 0.16 * k), b = brada(k, n);
        // Ruskan svänger i strömmen, följer med i munnen och sjunker till botten när det har lugnat sig.
        const biter = q.fas === 'biter' && s === nu && q.mal === k && q.tid > D.fram * 0.8, L = lage[i];
        if (biter) L.set(liten.x + sin(liten.vinkel) * 0.62, liten.y + 0.42, liten.z + cos(liten.vinkel) * 0.62);
        else if (ute) (L.y += (0.16 - L.y) * min(1, dt * 1.6)), (L.x += q.f[0] * dt * 0.5 * s.styrka), (L.z += q.f[1] * dt * 0.5 * s.styrka);
        else {
          // Åker luckan upp igen följer ruskan med upp från botten.
          const [x, z] = q.ruskan(s, k), y = D.hojd + 0.3 + 0.1 * sin(t * 2.7 + i * 2), langt = Math.hypot(x - L.x, y - L.y, z - L.z);
          L.lerp(pinne.set(x, y, z), langt < 0.3 || langt > 9 ? 1 : min(1, dt * 7));
        }
        vrid[i] = (ute ? 0.25 : 1) * 0.28 * sin(t * 3.1 + i * 1.7);
        // Pinnen rycks ut ur regeln och far en bit längs botten.
        ur[i] = ute ? max(ur[i], klam(tid / 0.55)) : max(0, ur[i] - dt * 3);
        const f = ur[i], ner = mjuk(f);
        varld(s, LUCKA.x + PINNE - 0.25 + 1.5 * Math.sqrt(f), (LUCKA.regel + 0.04) * (1 - ner) + 0.1 + 0.5 * sin(f * P), b + 0.4 * f * Math.sign(sida));
        o.rotation.set(0, -p.vinkel, f ? -2.4 * ner : 0.04 * sin(t * 6 + i), 'YXZ');
        o.scale.setScalar(1);
        satt(pinnar, i);
        pinne.set(0.46, 0, 0).applyQuaternion(o.quaternion).add(o.position);
        // Luckan faller när pinnen är borta, och slår i botten så att sanden yr.
        const l = s.luckor[k], skakar = ute && s.lyft > 0 && s.lyft < 1 ? 1 : 0, y = 0.06 + LUCKA.h / 2 + LUCKA.upp * (1 - l * l) + (l >= 1 && tid < 1.2 ? 0.12 * Math.abs(sin((tid - 0.45) * 12)) * max(0, 1 - (tid - 0.45) / 0.5) : 0);
        varld(s, LUCKA.x, y, b);
        if (l >= 1 && !fallit[i]) { fallit[i] = true; moln.runt(o.position.x + 0.3, 0.1, o.position.z, 7, 1.4, 0.5); bubblor.moln(o.position.x + 0.3, 0.6, o.position.z, 12, 0.13, 1.2); }
        // Vattnet trycker på underifrån: luckan skakar och det sprutar bubblor.
        if (skakar && Math.random() < dt * 14) bubblor.ny(o.position.x + 0.4, 0.2 + Math.random() * 0.5, o.position.z + (Math.random() - 0.5) * 0.7, 0.05 + Math.random() * 0.1, 1.6);
        if (l < 0.5) fallit[i] = false;
        o.rotation.set((ute ? 0.03 * skakar : 0.012) * sin(t * 13 + i), -p.vinkel, 0, 'YXZ');
        o.scale.set(1, 1, LUCKA.b / n / 1.02);
        satt(luckor, i);
        // Ruskan.
        const [rx, rz] = [L.x, L.z];
        o.position.copy(L);
        o.rotation.set(0.1 * sin(t * 2.3 + i), P / 2 - p.vinkel + vrid[i], 0.3 * sin(t * 1.9 + i), 'YXZ');
        const vid = s === nu && q.framfor === k ? 1.12 + 0.05 * sin(t * 8) : 1;
        o.scale.set(vid, vid, vid * (ute ? 0.85 : 1 + 0.05 * sin(t * 7 + i)));
        satt(ruskor, i);
        // Repet: ner från pinnen, längs botten förbi stenen och upp till ruskan.
        const c = kurva.points, stark = ute ? 0.3 * s.styrka : 1, [langs, tvars] = q.in_(s.p, rx, rz), punkt = (j: number, lx: number, y_: number, sz: number) => { const [x, z] = q.ut(s.p, lx, sz); c[j].set(x, y_, z); };
        c[0].copy(pinne);
        punkt(1, -5.1, 0.75 * (1 - 0.85 * ner), sida * 0.62);
        punkt(2, -3.4, 0.1, sida * 0.92);
        punkt(3, -0.6, 0.1, sida);
        punkt(4, 1.3, 0.12 + 0.05 * stark * (1 + sin(t * 4 + i)), sida);
        punkt(5, langs - 1.5, 0.12 + (L.y - 0.1) * 0.55 * stark, sida + (tvars - sida) * 0.6 + 0.1 * stark * sin(t * 3.4 + i));
        c[6].copy(L);
        for (let j = 0; j < N; j++) kurva.getPoint(klam((j - 1) / (N - 3)), mitt[i * N + j]);
      });
      rep.satt(mitt, () => 0.055);
      pinnar.klar(), luckor.klar(), ruskor.klar();
    }
    // Tecknen: ringen runt stenen, märket i strömmen för den lilla, och knappen över ruskan när den ligger rätt.
    const syns = !!nu && nara && !vy.film, s = nu?.p, dit = !!s && syns && m < s.sten.z + 13;
    if (s) {
      haller.g.position.set(s.sten.x, 0.07, s.sten.z);
      const [x, z] = q.ruskan(nu!, max(0, q.framfor >= 0 ? q.framfor : nu!.tagna.findIndex((g) => g < 0))), slapp = q.skallt >= 0 && q.traff;
      haller.rita(t, dt, { visa: dit && q.fas !== 'biter' && !slapp, nara: q.nara(stor), haller: q.haller });
      gul.g.position.set(s.sten.x, 2.75, s.sten.z);
      gul.rita(t, dt, dit && !q.haller && (q.fas === 'fri' || q.fas === 'drake') && !slapp && q.slappt < 0, q.nara(stor));
      skall.g.position.set(x, 0.07, z);
      skall.rita(t, dt, { visa: dit && q.fas === 'drake', nara: q.framfor >= 0 });
      bla.g.position.set(x, 2.75, z);
      bla.rita(t, dt, dit && q.fas === 'drake' && q.haller && q.skallt < 0, q.framfor >= 0);
      const [mx, mz] = q.ut(s, 2.5, q.haller ? 1 : 2.55);
      marke.rita(t, dt, dit && q.fas === 'fri', mx, mz, Math.hypot(liten.x - mx, liten.z - mz) < 0.9);
    } else haller.rita(t, dt, { visa: false, nara: false }), skall.rita(t, dt, { visa: false, nara: false }), gul.rita(t, dt, false), bla.rita(t, dt, false), marke.rita(t, dt, false, 0, 0, false);
  });
  return svar;
}
