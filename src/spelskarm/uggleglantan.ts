import * as THREE from 'three';
import { INST } from '../installningar';
import { iSkogen } from '../regler/skogen';
import type { Uggla } from '../regler/ugglan';
import { boll, dimma, farga, hud, kantad, pa, slump } from './former';
import { Flytt } from './mjukstart';
import { tassmarke } from './ringar';
import { boklov, fargaMed, rotform, tvasidig, type G, type P3 } from './skogsform';
import { ihopLys, Klunga, lys, lysmalat, vaken, type Plats, type Sken } from './skogsljus';
import type { Ugglan } from './uggla';
import type { Pensel, Varldsvy } from './varldsvy';

/** Gläntan framför ugglan: blicken som en ljuskägla över marken, kvistarna som knakar, mossan som är tyst och vindstöten full av löv. Allt läser samma siffror som reglerna. */
const P = Math.PI, klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mot = (nu: number, mal: number, takt: number, dt: number) => nu + (mal - nu) * (1 - Math.exp(-takt * dt));

// ---------- Blicken ----------
const DIS = 'uniform float dn,dl;varying vec3 vW;float iDis(){return 1.-smoothstep(dn+4.,dl+10.,length(vW-cameraPosition));}';
/** Marken i ljuset: en ljus kägla med en tydlig kant, så att man ser precis var man är säker. */
const golvljus = (u: Record<string, { value: unknown }>) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: u,
  vertexShader: 'varying vec3 vW;void main(){vec4 p=modelMatrix*vec4(position,1.);vW=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader: `uniform vec4 kaglor[2];uniform vec3 farg;uniform float tid;${DIS}
void main(){float l=0.;for(int i=0;i<2;i++){vec4 k=kaglor[i];vec2 d=vW.xz-k.xy;float fram=d.x*sin(k.z)+d.y*cos(k.z),sida=abs(d.x*cos(k.z)-d.y*sin(k.z)),b=${INST.skog.uggla.kagla[0].toFixed(3)}+${INST.skog.uggla.kagla[1].toFixed(3)}*max(0.,fram),ut=sida-b;
ut+=.05*sin(vW.x*2.3+vW.z*3.7)+.035*sin(vW.z*8.1-vW.x*5.);
float inne=smoothstep(.1,-.12,ut)*smoothstep(1.,4.,fram)*(1.-smoothstep(40.,46.,fram)),kant=exp(-ut*ut*9.);l=max(l,k.w*inne*(.3+.3*kant+.05*sin(vW.x*3.1+vW.z*2.3+tid)*sin(vW.z*1.7-tid*.7)));}
gl_FragColor=vec4(farg*l*iDis(),1.);}`,
});
/** Strålen i luften, från ögat ner till marken. */
const stralljus = (u: Record<string, { value: unknown }>) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: u,
  vertexShader: `attribute vec3 vart;uniform vec4 kaglor[2];uniform vec3 ogon[2];varying vec3 vW;varying vec3 vS;
void main(){int n=int(vart.z+.5);vec4 k=n==0?kaglor[0]:kaglor[1];vec3 o=n==0?ogon[0]:ogon[1];float R=42.,b=${INST.skog.uggla.kagla[0].toFixed(3)}+${INST.skog.uggla.kagla[1].toFixed(3)}*R;
vec3 slut=vec3(k.x+sin(k.z)*R+cos(k.z)*b*vart.x,.1,k.y+cos(k.z)*R-sin(k.z)*b*vart.x),p=mix(o+vec3(vart.x*.5,0.,0.),slut,vart.y);vS=vec3(vart.xy,k.w);vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  fragmentShader: `uniform vec3 farg;varying vec3 vS;${DIS}void main(){float s=1.-vS.x*vS.x;gl_FragColor=vec4(farg*vS.z*s*s*(1.-vS.y)*(.3+.25*exp(-vS.y*9.))*iDis(),1.);}`,
});
function strale(): THREE.BufferGeometry {
  const N = 14, M = 8, g = new THREE.BufferGeometry(), v: number[] = [], ix: number[] = [];
  for (let k = 0; k < 2; k++) for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) {
    v.push((i / N) * 2 - 1, j / M, k);
    if (i < N && j < M) { const a = k * (M + 1) * (N + 1) + j * (N + 1) + i; ix.push(a, a + 1, a + N + 1, a + 1, a + N + 2, a + N + 1); }
  }
  g.setAttribute('vart', new THREE.Float32BufferAttribute(v, 3)).setAttribute('position', new THREE.Float32BufferAttribute(v.map(() => 0), 3)).setIndex(ix);
  return g;
}

/** Ett drag i luften: en lång mjuk svans som rullar ihop sig i spetsen, som i en sagobok. Rullen är vänd mot kameran, och svansen släpar efter snett bakåt. */
function vinddrag(): G {
  const N = 60, bana = Array.from({ length: N }, (_, i): P3 => {
    const t = i / (N - 1), v = klam((t - 0.5) / 0.5), a = -P / 2 + v * 2.5 * P, r = 0.5 - 0.36 * v;
    return t < 0.5 ? [-2.7 + t * 5.4, 0.13 * Math.sin(t * 6.2), -2.4 + t * 4.8] : [Math.cos(a) * r, 0.5 + Math.sin(a) * r - 0.0, 0.12 * v];
  });
  return rotform(bana, (t) => 0.028 * Math.sin(P * Math.min(1, t * 1.05 + 0.02)) + 0.003, { n: 70, sidor: 4, ton: '#ffffff', mossa: 0 });
}
/** Dragen lägger bara till ljus. Då räcker det att göra färgen mörkare för att de ska tona bort. */
const luftdrag = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
// ---------- Mossan och kvistarna ----------
/** En kudde av mossa med små knoppar som tänds. */
function mosskudde(): G {
  const c = new THREE.Color(), ljus = new THREE.Color('#a9d977'), mork = new THREE.Color('#3f7a4d'), S = 22, knopp = (i: number): P3 => { const a = i * 2.4 + 0.6, d = 0.16 + 0.62 * Math.sqrt(i / 9); return [Math.cos(a) * d, topp(d, a) + 0.03, Math.sin(a) * d]; };
  // Bulorna runt om gör att den ser ut som flera små kuddar ihop.
  const topp = (d: number, a: number) => 0.2 * Math.sqrt(Math.max(0, 1 - d * d)) * (1 + 0.16 * Math.sin(a * 5 + d * 7)), kant = (a: number) => 1 + 0.07 * Math.sin(a * 5 + 1) + 0.05 * Math.sin(a * 8);
  const kudde = fargaMed(hud([1, 0.86, 0.6, 0.3, 0.001].map((d) => Array.from({ length: S }, (_, i): P3 => { const a = (i / S) * 2 * P; return [Math.cos(a) * d * kant(a), topp(d, a) - (d === 1 ? 0.04 : 0), Math.sin(a) * d * kant(a)]; }))), (x, y, z) => c.copy(mork).lerp(ljus, klam(y * 4.6 + 0.3 * Math.sin(x * 11 + z * 7) * Math.sin(z * 9))));
  return ihopLys([lys(kantad(kudde), 0.5), ...Array.from({ length: 9 }, (_, i) => lys(kantad(pa(boll(0.07, '#ffe48a', 5), ...knopp(i)), 0.6), 1.15))]);
}
/** Torra kvistar och löv över hela vägen, utom på mossan. De är bleka, så att man ser att det är något annat än gräset. */
function kvistmattan({ stort, smatt }: Pensel, { fran, till, tuvor }: Uggla['kvistar']) {
  const fri = (x: number, z: number, r: number) => tuvor.every(([tx, tz, tr]) => Math.hypot(tx - x, tz - z) > tr + r), BARK = ['#c9b393', '#b59d84', '#d6c4a2', '#a48f80'];
  let n = 0;
  for (let i = 0; i < 420 && n < 58; i++) {
    const x = (slump(i, 1) - 0.5) * 17, z = till + 0.2 + slump(i, 2) * (fran - till - 0.4), l = 0.55 + slump(i, 3) * 0.75, v = slump(i, 4) * P, dx = Math.cos(v) * l * 0.5, dz = Math.sin(v) * l * 0.5;
    if (![-1, 0, 1].every((s) => fri(x + dx * s, z + dz * s, 0.1))) continue;
    n++;
    const r = 0.032 + 0.028 * slump(i, 5), gren: P3 = [x + dx * 0.2 + dz * 0.34, 0.1, z + dz * 0.2 - dx * 0.34];
    stort(z, rotform([[x - dx, 0.05, z - dz], [x - dz * 0.12, 0.085, z + dx * 0.12], [x + dx, 0.045, z + dz]], (t) => r * (1.1 - 0.5 * t), { n: 3, sidor: 4, ton: BARK[i % 4] }), ...(i % 3 ? [] : [rotform([[x, 0.08, z], gren], (t) => r * 0.7 * (1 - 0.6 * t), { n: 1, sidor: 3, ton: BARK[(i + 1) % 4] })]));
  }
  smatt((fran + till) / 2, ...Array.from({ length: 210 }, (_, i): G | null => {
    const x = (slump(i, 11) - 0.5) * 18, z = till + slump(i, 12) * (fran - till);
    return fri(x, z, 0.12) ? (boklov(0.34 + 0.2 * slump(i, 13), ['#e2c08f', '#cfa77c', '#ecd5a6', '#b98d72'][i % 4], 0.5)).rotateZ((slump(i, 14) - 0.5) * 0.7).rotateY(slump(i, 15) * 6.3).translate(x, 0.06 + 0.05 * slump(i, 16), z) : null;
  }).filter((g): g is G => !!g));
}

export function uggleglantan(vy: Varldsvy, ljus: Sken, pensel: Pensel, ugglan: Ugglan) {
  const u = iSkogen(vy.v).uggla, { tuvor } = u.u.kvistar, U = INST.skog.uggla;
  kvistmattan(pensel, u.u.kvistar);
  const kaglor = { value: [new THREE.Vector4(), new THREE.Vector4()] }, ogon = { value: ugglan.ogon }, farg = { value: new THREE.Color('#ffeab0') }, LUGN = new THREE.Color('#ffeab0'), ARG = new THREE.Color('#ffb861'), stralen = { value: new THREE.Color() }, gemensamt = { kaglor, farg, dn: dimma.nara, dl: dimma.langt, tid: { value: 0 } };
  const golv = new THREE.Mesh(new THREE.PlaneGeometry(30, 44).rotateX(-P / 2), golvljus(gemensamt)), luft = new THREE.Mesh(strale(), stralljus({ ...gemensamt, ogon, farg: stralen }));
  golv.position.set(u.u.x, 0.06, u.u.z + 24);
  golv.renderOrder = 6;
  luft.renderOrder = 7;
  golv.frustumCulled = luft.frustumCulled = false;
  vy.rot.add(golv, luft);
  // Mossan.
  const platser = tuvor.map(([x, z, r], i): Plats => ({ x, y: 0.01, z, s: r, vrid: i * 1.7, vaken: 0 })), kuddar = new Klunga(vy, mosskudde(), platser, 0.035), sken = tuvor.map(([x, z]) => ljus.ny({ x, y: 0.3, z, golv: 0.03, r: 1.5, gloria: 0, farg: '#ffdc7a' })), glod = tuvor.map(() => 0);
  const tass = new THREE.Mesh(vaken(lys(tassmarke('skall', 1.25), 0.9), 1), lysmalat);
  vy.rot.add(tass);
  const tassen = new Flytt(), tassmal = new THREE.Vector3();
  // Vindstöten: löv som far förbi, löv som virvlar runt hundarna, och vita drag i luften.
  const TON = ['#ff9a45', '#ffc050', '#ee6f3c', '#ffdf80', '#d4566a', '#e9d2a4'].map((f) => new THREE.Color(f)), RUNT = 36, yr = Array.from({ length: 150 }, (_, i): Plats => ({ x: 0, y: -40, z: u.u.z, s: 0.32 + 0.26 * slump(i, 1), vaken: 0.3, farg: TON[i % 6], q: new THREE.Quaternion() })), vinden = new Klunga(vy, lys(farga(tvasidig(boklov(1, '#ffffff', 0.2)), '#ffffff'), 0.4), yr, 0), e = new THREE.Euler();
  const drag = Array.from({ length: 9 }, (_, i): Plats => ({ x: 0, y: -40, z: u.u.z, s: 0.9 + 0.7 * slump(i, 21), vaken: 0, vrid: (slump(i, 27) - 0.5) * 0.5 + (i % 2 ? P : 0) * 0, farg: new THREE.Color(0, 0, 0) })), dragen = new Klunga(vy, vinddrag(), drag, 0, { material: luftdrag });

  vy.uppdatera.push((t, dt) => {
    const z = (vy.v.hundar[0].z + vy.v.hundar[1].z) / 2, nara = Math.abs(z - u.u.z - 20) < 60, k = nara && !vy.film ? u.kaglorna() : [], arg = u.lage === 'hoar';
    gemensamt.tid.value = t;
    farg.value.lerpColors(LUGN, ARG, arg ? klam(u.t / 0.25) : 0);
    // Kameran sänker sig när hon har sett dem. Då syns strålen från kanten, och därför tonar den bort.
    stralen.value.copy(farg.value).multiplyScalar(arg ? 1 - klam(u.t / 0.2) : 1);
    kaglor.value.forEach((q, i) => { const s = k[i]; s ? q.set(s.x, s.z, s.a, s.f * (arg ? 1.25 : 1)) : q.set(0, 0, 0, 0); });
    // Finns bara ett ljus måste strålen komma ur rätt öga.
    if (k.length === 1) ogon.value = [ugglan.ogon[k[0].x > u.u.x ? 1 : 0], ugglan.ogon[1]];
    else ogon.value = ugglan.ogon;
    golv.visible = luft.visible = k.length > 0;
    // Mossan tänds där den lilla går. Nästa tuva glittrar till, med hennes tass på.
    const sist = u.vilar && u.tur >= u.u.delar[1], nasta = u.tuvor.indexOf(false);
    platser.forEach((q, i) => {
      glod[i] = mot(glod[i], u.tuvor[i] ? 1 : sist && i === nasta ? 0.3 + 0.12 * Math.sin(t * 3.4) : 0.06, 5, dt);
      q.vaken = glod[i];
      q.hojd = 1 + 0.12 * Math.sin(klam(glod[i]) * P) * +u.tuvor[i];
      sken[i].styrka = nara ? 0.62 * klam((glod[i] - 0.1) / 0.9) : 0;
    });
    kuddar.rita(z);
    // Är tuvan tänd bleknar tassen där och kommer fram på nästa.
    if (nasta >= 0) tassmal.set(tuvor[nasta][0], 0.2, tuvor[nasta][1]);
    tassen.steg(dt, sist && nasta >= 0 && !vy.film, tassmal);
    tass.visible = nara && tassen.syns > 0.03;
    if (tass.visible) tass.position.copy(tassen.har), tass.scale.setScalar(tassen.syns * (1 + 0.08 * Math.sin(t * 4)));
    // Vindstöten.
    const w = arg ? u.t - U.stot + 0.12 : u.yr > 0 ? U.blaser + 0.12 + U.yr - u.yr : -1;
    vinden.g.visible = dragen.g.visible = w > 0 && w < 2.7;
    if (!vinden.g.visible) return;
    yr.forEach((q, i) => {
      const v = t * (5 + 3 * slump(i, 6)) + i;
      if (i < RUNT) {
        // En virvel runt var och en av hundarna så länge de flyger.
        const n = i % 2, h = vy.v.hundar[n], f = klam((w - 0.12) / U.blaser), a = i * 1.7 + w * 9, r = (0.75 + 0.75 * slump(i, 3)) * (0.7 + 0.6 * f);
        Object.assign(q, { x: h.x + Math.cos(a) * r, y: u.med[n] && f > 0.02 ? h.y + 0.5 + 0.8 * (slump(i, 4) - 0.35) + 0.4 * Math.sin(a * 0.7 + i) - 1.6 * klam((f - 0.9) * 10) * slump(i, 5) : -40, z: h.z + Math.sin(a) * r * 0.9 });
      } else {
        const s = w - slump(i, 2) * 0.7, bana = Math.max(0, s) * (18 + 10 * slump(i, 3)), slut = 30 + 14 * slump(i, 4), d = Math.max(0, bana - slut) / 9, ut = (slump(i, 5) - 0.5) * 15;
        Object.assign(q, { x: u.u.x + ut * (0.5 + 0.5 * klam(bana / 20)) + 0.9 * Math.sin(v), y: s <= 0 ? -40 : Math.max(0.05, 0.5 + 3.4 * slump(i, 7) + 0.7 * Math.sin(v * 0.8 + 1) - 1.6 * d * d), z: u.u.z + 5 + Math.min(bana, slut + 1.5 * d) });
      }
      q.q!.setFromEuler(e.set(v * 1.3, v * 0.9, i));
    });
    drag.forEach((q, i) => {
      const s = w - 0.05 - slump(i, 22) * 0.95, k = klam(s / 0.95);
      Object.assign(q, { x: u.u.x + (slump(i, 23) - 0.5) * 11, y: s > 0 && k < 1 ? 0.7 + 3 * slump(i, 24) : -40, z: u.u.z + 6 + k * (24 + 16 * slump(i, 25)), hojd: 0.8 + 0.5 * slump(i, 26) });
      q.farg!.setRGB(0.3, 0.36, 0.46).multiplyScalar(Math.sin(P * k));
    });
    dragen.rita(z, {}, 62, 30);
    vinden.rita(z, {}, 62, 30);
  });
}
