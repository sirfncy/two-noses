import * as THREE from 'three';
import { INST } from '../installningar';
import { iSkogen, type P3 as Punkt, type StamLage } from '../regler/skogen';
import { SKOGEN } from '../varldar/bokskogen';
import { boll, glsl, hud, kontur, slump } from './former';
import { Handlingsknapp } from './symbol';
import { tassmarke } from './ringar';
import { bokradie } from './rotter';
import { ihopLys, Klunga, LJUS, lys, lysmalat, lysmaterial, vaken, type Plats, type Sken } from './skogsljus';
import { fargaMed, rotform, tjocktlov, type P3 } from './skogsform';
import { Strangar } from './strangar';
import type { Pensel, Varldsvy } from './varldsvy';

/** Bärnstenen i barken, som tänds av ett skall, och kådan som rinner ut över klyftan och stelnar till en bro. */
const P = Math.PI, klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), { skog: S } = INST;
const mjuk = (t: number) => { const k = klam(t); return k * k * (3 - 2 * k); };

/** En klump bärnsten: en stor droppe som har stelnat på väg ner längs barken, med ett litet löv som fastnade för länge sedan. */
function klump() {
  const c = new THREE.Color(), kant = new THREE.Color('#b8590f'), mitt = new THREE.Color('#ee8f1c'), ljus = new THREE.Color('#ffc548');
  const droppe = (r: number, h: number, n: number) => fargaMed(hud(Array.from({ length: n }, (_, i) => { const a = -(i / n) * 2 * P; return ([[0.02, 0.62], [0.2, 0.55], [0.42, 0.36], [0.72, 0.08], [0.95, -0.2], [1, -0.42], [0.86, -0.68], [0.5, -0.86], [0.02, -0.92]] as const).map(([x, y]): P3 => [Math.sin(a) * x * r * (1 + 0.04 * Math.sin(a * 3 + r * 9)), y * h, Math.cos(a) * x * r * 0.74]); })), (x, y, z) => c.copy(kant).lerp(mitt, klam(z / r / 0.5)).lerp(ljus, klam(0.55 - (y / h) * 0.9 - (Math.abs(x) / r) * 0.75) * klam(z / r / 0.4)));
  return ihopLys([
    lys(droppe(0.36, 0.62, 18), 1), lys(droppe(0.085, 0.16, 8).translate(0.05, -0.72, 0), 1), lys(droppe(0.055, 0.1, 7).translate(0.02, -0.93, 0), 1),
    lys(boll(0.05, '#fff3c4', 7).scale(0.75, 2.1, 0.5).rotateZ(-0.34).translate(-0.15, 0.05, 0.235), 1), lys(boll(0.024, '#fff3c4', 6).translate(-0.215, -0.17, 0.215), 1),
    lys(tjocktlov(0.24, '#a34d0c', 0.1).rotateX(P / 2).rotateZ(0.9).translate(0.09, -0.16, 0.262), 0.8),
  ]);
}

/** Kådan: rinner som honung, och stelnar till bärnsten som man ser in i. `flyt` är 1 när den rinner och 0 när den är hård. */
const kadfarg = lysmaterial('kada', ['attribute float flyt;varying float vFlyt;\n', 'vFlyt=flyt;'], `
float rin=n3(vec3(vQ.x*2.3,vQ.y*2.6+tid*2.2*vFlyt,vQ.z*.42+tid*2.2*vFlyt)),fin=n3(vec3(vQ.x*3.4,vQ.y*4.,vQ.z*2.7+tid*2.*vFlyt)),blank=n3(vec3(vQ.x*3.6+3.,1.,vQ.z*.62+tid*1.8*vFlyt)),bubbla=n3(vQ*vec3(5.5,5.5,5.));
vec3 hard=mix(${glsl('#c96d12')},${glsl('#f5a22a')},smoothstep(.28,.68,rin));hard=mix(hard,${glsl('#8f430c')},smoothstep(.69,.73,fin)*.6);hard=mix(hard,${glsl('#ffc95a')},smoothstep(.72,.75,bubbla)*.8);hard=mix(hard,${glsl('#ffdc8c')},smoothstep(.68,.7,blank)*.8);
vec3 vat=mix(${glsl('#f79a1c')},${glsl('#ffc244')},smoothstep(.36,.6,rin));vat=mix(vat,${glsl('#fff0b4')},smoothstep(.64,.68,blank)*.9);
diffuseColor.rgb*=mix(hard,vat,vFlyt);`, 'varying float vFlyt;\n');

/** Bron: ett band av kåda från strand till strand, som läggs om rad för rad medan den rinner. */
class Kadbro {
  private readonly rader = 52;
  private readonly runt = 14;
  private geo = new THREE.BufferGeometry();
  private pos: Float32Array;
  private glod: Float32Array;
  private flyt: Float32Array;
  private klar = false;
  private droppar: Klunga;
  private hang: Plats[];
  readonly g = new THREE.Group();
  constructor(vy: Varldsvy, ljus: Sken, private q: StamLage) {
    const { rader: N, runt: M } = this, bro = q.s.bro!, index: number[] = [], nr = new THREE.BufferAttribute(new Float32Array(N * M * 3), 3);
    this.pos = new Float32Array(N * M * 3);
    this.glod = new Float32Array(N * M);
    this.flyt = new Float32Array(N * M);
    for (let i = 0; i < N - 1; i++) for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + ((j + 1) % M); index.push(a, a + M, b, b, a + M, b + M); }
    const vit = new Float32Array(N * M * 3).fill(1);
    this.geo.setIndex(index).setAttribute('position', new THREE.BufferAttribute(this.pos, 3)).setAttribute('normal', nr).setAttribute('kontur', nr).setAttribute('color', new THREE.BufferAttribute(vit, 3)).setAttribute('glod', new THREE.BufferAttribute(this.glod, 1)).setAttribute('flyt', new THREE.BufferAttribute(this.flyt, 1));
    vaken(this.geo, 1);
    const m = new THREE.Mesh(this.geo, kadfarg), k = new THREE.Mesh(this.geo, kontur(0.06, '#5a2a12'));
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = k.frustumCulled = false;
    this.g.add(m, k);
    vy.rot.add(this.g);
    vy.bitar.push({ g: this.g, z: (bro.fran[2] + bro.till[2]) / 2, d: q.broLangd });
    // Droppar som hänger under kanten.
    this.hang = Array.from({ length: 24 }, (_, i) => { const f = 0.06 + ((i >> 1) / 12) * 0.9 + slump(i, 7) * 0.04, [x, y, z] = q.broPunkt(f), s = i % 2 ? 1 : -1; return { x: x + s * bro.b * (0.36 + slump(i, 8) * 0.08), y: y - 0.16, z, s: 0.8 + slump(i, 9) * 0.7, hojd: 0, vaken: 1 }; });
    this.droppar = new Klunga(vy, lys(boll(0.12, (_x, y) => (y > 0 ? '#e58d1f' : '#ffc452'), 9).scale(1, 2.1, 1).translate(0, -0.2, 0), 0.9), this.hang, 0.04);
    const kallor = [0.15, 0.4, 0.62, 0.86].map((f) => { const [x, , z] = q.broPunkt(f); return { f, k: ljus.ny({ x, y: 0, z, golv: -1.12, r: 3, gloria: 0, farg: LJUS.kada }) }; });
    vy.uppdatera.push((t) => {
      const z = (vy.v.hundar[0].z + vy.v.hundar[1].z) / 2, { framme } = q;
      for (const { f, k } of kallor) k.styrka = 0.5 * mjuk((framme - f) * 5) * (1 + 0.05 * Math.sin(t * 2 + f * 9));
      this.hang.forEach((d, i) => { const [, y, dz] = q.broPunkt(klam((d.z - bro.fran[2]) / (bro.till[2] - bro.fran[2]))), a = (framme - klam((dz - bro.fran[2]) / (bro.till[2] - bro.fran[2]))) * q.broLangd; d.y = y - 0.14; d.hojd = mjuk(a / 3.2) * (0.9 + 0.5 * slump(i, 3)); d.s = a > 0.4 ? 0.8 + slump(i, 9) * 0.7 : 0; });
      this.droppar.rita(z);
      this.g.visible = q.flode > S.kada.ner - 0.05;
      if (!this.g.visible || this.klar || Math.abs(z - bro.fran[2]) > 60) return;
      this.lagg(t);
      this.klar = q.flode > 50 || (q.stel >= 1 && q.flode > S.kada.ner + S.kada.stelnar + q.broLangd / S.kada.fart + 1.5);
    });
  }
  private lagg(t: number) {
    const { rader: N, runt: M, q, pos, glod, flyt } = this, { fran, till, b } = q.s.bro!, L = q.broLangd, dx = (till[0] - fran[0]) / L, dz = (till[2] - fran[2]) / L, UT = 1.15, langs = L + 2 * UT, front = q.framme >= 1 ? langs + 9 : q.framme * (L + UT) + UT * mjuk((q.flode - S.kada.ner) * 2), stel = q.stel * langs * 1.05;
    for (let i = 0; i < N; i++) {
      const s = (i / (N - 1)) * langs, bakom = front - s, f = klam((s - UT) / L), [bx, by, bz] = q.broPunkt(f), utover = s < UT ? s - UT : s > UT + L ? s - UT - L : 0, x0 = bx + dx * utover, z0 = bz + dz * utover, aker = klam((bakom - stel * 0) / 9), hard = klam((stel - s) / 1.4 + (q.stel >= 1 ? 1 : 0));
      // Fram i spetsen är den smal och tjock, och breder ut sig efter hand. Vid stränderna flyter den ut som en tunga på marken.
      const spets = mjuk(bakom / 1.7), ande = Math.min(s, langs - s), rund = Math.sqrt(klam(1 - (1 - klam(ande / 1.25)) ** 2)), land = Math.abs(utover) > 0 ? 1 : 0, bredd = (b / 2) * (1 + 0.07 * Math.sin(s * 1.7) + 0.05 * Math.sin(s * 3.1 + 2) + 0.1 * Math.exp(-ande * 0.6)) * Math.sqrt(spets) * rund, tjock = (land ? 0.1 : 0.2 + 0.05 * Math.sin(s * 2.3)) * spets + 0.3 * Math.exp(-((bakom - 0.55) ** 2) * 3.2) * (aker < 1 ? 1 : 0), vag = (1 - hard) * 0.05 * Math.sin(s * 3 - t * 9) * spets;
      for (let j = 0; j < M; j++) {
        const v = (j / M) * 2 * P, c = Math.cos(v), sn = Math.sin(v), x = Math.sign(c) * Math.abs(c) ** 0.75 * bredd, y = sn > 0 ? 0.055 * Math.sin(v) ** 0.5 * spets + (tjock - 0.2) * Math.max(0, sn) * (bakom < 1.6 ? 1 : 0) : -tjock * (1 + 0.35 * Math.sin(s * 5 + j * 2)) * Math.abs(sn), n = i * M + j;
        pos[n * 3] = x0 - dz * x;
        pos[n * 3 + 1] = by + y + vag - (bakom < 1.2 && !land ? 0.25 * (1 - bakom / 1.2) : 0) + (land ? 0.02 : 0);
        pos[n * 3 + 2] = z0 + dx * x;
        flyt[n] = 1 - hard;
        glod[n] = 0.72 + 0.28 * (1 - hard);
      }
    }
    for (const namn of ['position', 'glod', 'flyt']) this.geo.attributes[namn].needsUpdate = true;
    this.geo.computeVertexNormals();
  }
}

/** Var klumpen sitter i barken vid varje grepp, och åt vilket håll den är vänd. */
function klumparna(q: StamLage): { p: P3; vrid: number; luta: number; s: number }[] {
  const { id, grepp } = q.s, n = grepp.length - 1;
  return grepp.map(([x, y, z], i) => {
    const s = i === n && q.s.bro ? 1.5 : 1.12;
    if (id === 'boken') { const [mx, mz] = SKOGEN.BOKEN.mitt, a = Math.atan2(x - mx, z - mz), h = Math.min(y + 0.75, 6.35), r = i === n ? bokradie(h, a) - 0.1 : bokradie(h, a); return { p: [mx + Math.sin(a) * r, h, mz + Math.cos(a) * r], vrid: a, luta: -0.05, s }; }
    if (id === 'stam2') { if (i < 1) return { p: [x, y + 0.85, -159.7 + 1.22], vrid: 0, luta: 0, s }; return { p: [x, y + 0.42, z - 0.5 + (i === 1 ? -0.1 : 0)], vrid: 0, luta: -0.55, s }; }
    return { p: [x, y + 0.8, -118.4 + 0.94 * (1 - 0.2 * ((y + 0.8) / 14) ** 0.65) + 0.05], vrid: (x - 5.4) * 0.8, luta: 0, s };
  });
}

/** Bärnstenen, kådan och märkena där hundarna ska stå. */
export function barnstenen(vy: Varldsvy, ljus: Sken, { stort }: Pensel) {
  const s = iSkogen(vy.v), alla = s.stammar.flatMap((q) => klumparna(q).map((k, n) => ({ q, n, ...k, sist: n === q.s.grepp.length - 1 && !!q.s.bro })));
  const platser: Plats[] = alla.map(({ p: [x, y, z], vrid, luta, s: st }) => ({ x, y, z, s: st, vrid, luta, rull: (slump(x, y) - 0.5) * 0.3, vaken: 0 })), klunga = new Klunga(vy, klump(), platser, 0.045, { skugga: true }), nyss = alla.map(() => 9);
  const kallor = alla.map(({ p: [x, y, z], vrid }) => ljus.ny({ x: x + Math.sin(vrid) * 0.4, y, z: z + Math.cos(vrid) * 0.4, r: 1, gloria: 1.15, farg: LJUS.kada, lampa: 2.2 }));
  // Strömmen från proppen ner till bron: ett tjockt rör som först söker sig ner och sedan släpper uppifrån.
  const broar = s.stammar.filter((q) => q.s.bro), R = 18, guld = new THREE.Color('#f7a022'), ljusguld = new THREE.Color('#ffd873'), strommar = new Strangar(vy, broar.length, R, 8, (_k, i, j) => ((i + j) % 5 === 0 ? ljusguld : guld), { kant: 0.045, material: lysmalat, egna: { glod: () => 1, vaken: () => 1 } });
  strommar.g.visible = false;
  const vag = (q: StamLage, u: number): P3 => { const a = klumparna(q).at(-1)!.p, b = q.s.bro!.fran as Punkt, h = u ** 0.85; return [a[0] + (b[0] - a[0]) * h, a[1] - 0.3 + (b[1] + 0.1 - a[1] + 0.3) * u ** 1.7, a[2] + 0.1 + (b[2] - a[2] - 0.1) * u ** 1.25]; };
  for (const q of broar) {
    new Kadbro(vy, ljus, q);
    // En tunn rot som redan spänner över klyftan. Det är den som kådan följer.
    const { fran, till } = q.s.bro!, L = q.broLangd, ut = 1.1 / L, p = (f: number): P3 => { const m = q.broPunkt(klam(f)); return [m[0] + (till[0] - fran[0]) * (f - klam(f)), m[1] - 0.16 - (f < 0 || f > 1 ? 0.3 : 0), m[2] + (till[2] - fran[2]) * (f - klam(f))]; };
    stort((fran[2] + till[2]) / 2, rotform([-ut, 0.02, 0.25, 0.5, 0.75, 0.98, 1 + ut].map(p), (t) => 0.13 + 0.05 * Math.abs(t - 0.5), { n: 34, sidor: 7, fro: q.broLangd, mossa: 0.3 }));
  }
  const marken = s.stammar.map((q) => {
    const [fx, fz] = q.s.fot, inne = q.s.inne, knapp = new Handlingsknapp('klibb', 0.8), skall = new Handlingsknapp('skall', 0.7), tass = vy.lagg(new THREE.Mesh(vaken(lys(tassmarke('skall', 1.6), 0), 0), lysmalat), 0, 0, 0);
    vy.lagg(knapp.g, fx, 2.1, fz + 0.3);
    vy.lagg(skall.g, 0, 1.7, 0);
    return { q, inne, fot: vy.ring(0.95, 'klibb', 'hall', fx, 0.05, fz), under: vy.ring(0.85, 'skall', 'klick', 0, 0.05, 0), knapp, skall, tass, x: q.s.under[0][0], z: q.s.under[0][1] };
  });
  vy.uppdatera.push((t, dt) => {
    const [e, k] = [vy.v.hundar[vy.v.med('skall')], vy.v.hundar[vy.v.med('klibb')]], z = (e.z + k.z) / 2;
    alla.forEach(({ q, n, p: [x, y, zz], s: st, sist, vrid }, i) => {
      const m = platser[i], tand = q.lyst(n) && !(sist && q.flode >= 0), fore = m.vaken;
      nyss[i] = tand && fore < 0.2 ? 0 : nyss[i] + dt;
      m.vaken += ((tand ? (n ? 0.95 : 0.7) + 0.08 * Math.sin(t * 3 + i) : 0) - m.vaken) * Math.min(1, dt * (tand ? 14 : 5));
      // Den hoppar till när den tänds, och bågnar när den stora drar i proppen.
      const drar = sist && q.fas === 'drar' ? klam(q.tid / S.klattra.drar) : 0, borta = sist && q.flode >= 0 ? klam(q.flode * 4) : 0, st_ = st * (1 + 0.35 * Math.exp(-nyss[i] * 5) * Math.cos(nyss[i] * 18)) * (1 - 0.62 * borta) * (1 + 0.25 * drar), ut = drar * 0.22 + (drar ? 0.03 * Math.sin(t * 40) : 0);
      Object.assign(m, { s: st_, x: x + Math.sin(vrid) * ut, y: y - drar * 0.08, z: zz + Math.cos(vrid) * ut });
      kallor[i].styrka = m.vaken * 0.36 * (1 - borta);
    });
    klunga.rita(z);
    let strom = false;
    broar.forEach((q, k_) => {
      const slut = S.kada.ner + q.broLangd / S.kada.fart, a = klam((q.flode - slut + 0.2) / 0.7), b = klam(q.flode / S.kada.ner), syns = q.flode >= 0 && q.flode < slut + 0.7;
      strom ||= syns;
      const p = Array.from({ length: R }, (_, i) => { const u = a ** 2 + (Math.max(a ** 2, b) - a ** 2) * (i / (R - 1)); return vag(q, syns ? u : 1); });
      strommar.satt(k_, p, (i) => (syns ? (0.17 + 0.05 * Math.sin(i * 1.3 - t * 16)) * Math.min(1, (R - 1 - i) / 2 + (b < 1 ? 0.5 : 1)) * Math.min(1, i / 1.5 + 0.55) * (1 - a * 0.6) : 0));
    });
    strommar.g.visible = strom;
    if (strom) strommar.klart();
    for (const m of marken) {
      const { q } = m, last = q.s.grepp.length - 1, borjan = !q.fas && !(q.s.bro ? q.flode >= 0 : vy.v.ben.has(1)) && !vy.film, vantar = q.fas === 'sitter' && q.pa < last && !q.lyst(q.pa + 1), [fx, fz] = q.s.fot, vid = Math.hypot(k.x - fx, k.z - fz) < 1.5;
      m.fot.rita(t, dt, { visa: borjan, nara: Math.hypot(k.x - fx, k.z - fz) < 5, haller: q.fas === 'upp' });
      m.knapp.rita(t, dt, borjan && Math.hypot(k.x - fx, k.z - fz) < 7, vid);
      const [ux, uz] = m.inne ? [m.inne[0], SKOGEN.BOKEN.z + 2.6] : q.s.under[Math.min(q.pa + 1, last)], framme = m.inne ? Math.hypot(e.x - m.inne[0], e.z - m.inne[1]) < m.inne[2] : Math.hypot(e.x - ux, e.z - uz) < 1.3;
      // Märket glider dit den lilla ska stå härnäst.
      m.x += (ux - m.x) * Math.min(1, dt * 7);
      m.z += (uz - m.z) * Math.min(1, dt * 7);
      m.under.g.parent!.position.set(m.x, 0.05, m.z);
      m.tass.position.set(m.x, 0.06, m.z);
      m.under.rita(t, dt, { visa: vantar && !(m.inne && framme), nara: framme });
      m.tass.visible = vantar && !(m.inne && framme);
      m.skall.g.position.set(m.x, m.inne ? 2.3 : 1.75, m.inne ? SKOGEN.BOKEN.z + 2.2 : m.z);
      m.skall.rita(t, dt, vantar, framme);
    }
  });
  // Den ihåliga boken lyser inifrån: genom hålet i roten och upp ur toppen.
  const boken = s.stam('boken'), [bx, bz] = SKOGEN.BOKEN.mitt, inne = [ljus.ny({ x: bx, y: 0.6, z: bz + 2.4, golv: 0.01, r: 2.1, gloria: 1.5, farg: LJUS.kada, lampa: 5 }), ljus.ny({ x: bx, y: 7.2, z: bz, r: 1, gloria: 3, farg: LJUS.kada })];
  vy.uppdatera.push((_, dt) => { for (const k of inne) k.styrka += ((boken.lyser > 0.6 ? 0.75 : boken.lyser > 0 ? 0.4 : 0) - k.styrka) * Math.min(1, dt * 8); });
}
