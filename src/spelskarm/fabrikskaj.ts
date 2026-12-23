import * as THREE from 'three';
import type { Fabriken, Fabriksdata } from '../regler/fabriken';
import type { Portdata } from '../regler/fabriksfynd';
import { boll, cyl, farga, hud, ihop, pa, ring, ror, sak, slump, svarv } from './former';
import { kexmur } from './fabrikshall';
import { skymning } from './fabriksskymning';
import { figurform, gele, grupp, klam, mjuk, P, polkapinne, polkaror, Skara, synsVid, TON, virvel, type G, type P3 } from './fabriksform';
import { VEMFARG } from './ringar';
import { Slang } from './slang';
import type { Pensel, Varldsvy } from './varldsvy';

/** Slutet av fabriken: lastporten som rullar isär i tre ryck, kajen utanför där det snöar, och tygkassen som hänger kvar på sin krok. */
const GUL = VEMFARG.klibb, IS = '#cfe6f8', KALL = ['#a9cbe9', '#ffffff'] as const, RANDER = ['#ff9bb3', '#fff3ea'];

// ---------- Porten ----------
/** Ena halvan av porten: randig, rund upptill och med ett halvt hjärta som fönster. Den raka sidan ligger i x = 0, och s säger åt vilket håll resten ligger. */
export function porthalva(b: number, s: 1 | -1): G {
  const H = 3.5, form = new THREE.Shape(), hjarta = figurform('hjarta').getPoints(10).filter((q) => q.x <= 0.001).slice(0, 21);
  form.moveTo(0, 0.42).lineTo(0, H).quadraticCurveTo(s * b * 0.62, H - 0.06, s * (b - 0.3), H - 0.95).quadraticCurveTo(s * b, H - 1.15, s * b, H - 1.5).lineTo(s * b, 0.72).quadraticCurveTo(s * b, 0.42, s * (b - 0.3), 0.42).lineTo(0, 0.42);
  const ram = ([[0.1, 0.52], [0.1, H - 0.1], [b * 0.4, H - 0.2], [b * 0.66, H - 0.52], [b - 0.34, H - 1], [b - 0.1, H - 1.5], [b - 0.1, 0.76], [b - 0.34, 0.52], [0.1, 0.52]] as const).map(([x, y]): P3 => [s * x, y, 0.16]);
  const ruta = (k: number, z: number, f: string) => farga(new THREE.ShapeGeometry(new THREE.Shape(hjarta.map((q) => new THREE.Vector2(-s * q.x * k + s * 0.2, q.y * k + 1.95)))).translate(0, 0, z), f);
  return ihop([
    // Målad i lodräta ränder, som en karamell.
    farga(new THREE.ExtrudeGeometry(form, { depth: 0.2, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2, curveSegments: 12 }).translate(0, 0, -0.1), (x) => RANDER[Math.floor((x + 20) / 0.43) % 2]),
    ...ram.slice(1).map((q, i) => ror([ram[i], q], 0.1, TON.gradde, 1, 8)), ...ram.map((q) => pa(boll(0.1, TON.gradde, 8), ...q)), ruta(1.12, 0.165, TON.gradde), ruta(0.9, 0.175, '#a8d2f2'), ruta(0.5, 0.185, '#e6f4ff'),
  ]);
}
/** Kallt ljus som faller in på golvet genom öppningen och blir bredare med avståndet. */
const ljusmaterial = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { w: { value: 0 } },
  vertexShader: 'varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'uniform float w;varying vec2 p;void main(){float b=w+p.y*.34;gl_FragColor=vec4(.86,.94,1.,.62*smoothstep(0.,.5,w)*(1.-smoothstep(b-.5-p.y*.12,b+p.y*.1+.02,abs(p.x)))*(1.-smoothstep(2.,12.5,p.y)));\n#include <colorspace_fragment>\n}',
});

/** Det som står still vid porten. Muren står en bit bakom den, så att halvorna får plats framför när de har rullat isär. */
export function portform({ x, z, b, kedja: [kx, kz] }: Portdata): G[] {
  const Z = z + 0.28;
  return [...kexmur(-13.6, x - b - 0.1, z - 0.52, 2.2, 5, KALL), ...kexmur(x + b + 0.1, 13.6, z - 0.52, 2.2, 9, KALL),
    // Stolparna, istapparna under glasyren och skenan i golvet.
    ...[-1, 1].flatMap((s) => [polkapinne(3.9, 0.24, { sidor: 13 }).translate(x + s * (b + 0.12), 0, z - 0.42), pa(boll(0.36, '#fff3c0', 14), x + s * (b + 0.12), 4.2, z - 0.42), pa(boll(0.38, '#ffffff', 12), x + s * (b + 0.12), 4.42, z - 0.42, [0, 0, 0], [1, 0.42, 1]), ...Array.from({ length: 9 }, (_, i) => { const l = 0.3 + slump(i, s + 2) * 0.55; return pa(cyl(0.085, 0.012, l, IS, 7), x + s * (b + 0.7 + i * 1.12 + slump(i, s) * 0.5), 1.98 - l / 2, z - 0.02); })]),
    pa(cyl(0.07, 0.07, b * 4.1, TON.lakrits, 8), x, 0.03, Z, [0, 0, P / 2]),
    // Stolpen med kugghjulet som kedjan löper över.
    polkapinne(2.5, 0.2, { farger: [TON.gradde, '#ffd277'], sidor: 12 }).translate(kx, 0, kz), pa(gele(0.62, 0.34, GUL), kx, 0, kz)];
}
/** Kugghjulet som kedjan löper över. */
export const kuggform = () => ihop([pa(cyl(0.62, 0.62, 0.18, '#ffc84a', 30), 0, 0, 0, [P / 2, 0, 0]), ...Array.from({ length: 10 }, (_, i) => pa(boll(0.13, '#ffc84a', 8), Math.sin(i * 0.628) * 0.66, Math.cos(i * 0.628) * 0.66, 0)), pa(virvel(0.34, 0.26, { farger: [TON.gradde, '#ff9bb3'] }), 0, 0, 0.02)]);

function portvy(vy: Varldsvy, f: Fabriken, pensel: Pensel) {
  const L = f.porten, { x, z, b, kedja: [kx, kz] } = L.d, Z = z + 0.28, klibb = vy.v.med('klibb');
  pensel.stort(z, ...portform(L.d));
  const g = grupp(vy, 0, 0, z, 5), halvor = ([-1, 1] as const).map((s) => { const q = sak(porthalva(b, s), 0.05); g.add(q); return { q, s }; }), hjul = new Skara(vy, virvel(0.37, 0.22, { rander: 3 }), 4, { kant: 0.04 });
  g.position.z = 0;
  const kugge = sak(kuggform(), 0.04), ringen = sak(pa(ring(0.27, 0.085, GUL), 0, -0.27, 0), 0.035);
  kugge.position.set(kx, 2.62, kz + 0.1);
  g.add(kugge, ringen);
  // Kedjans länkar är en slang som är tjock och smal om vartannat.
  const mork = new THREE.Color('#e0a02c'), ljus = new THREE.Color('#ffd879'), lank = [18, 26].map((n) => ({ n, s: new Slang(n, 7, (i) => (i % 2 ? ljus : mork), 0.03), p: Array.from({ length: n }, () => new THREE.Vector3()) }));
  lank.forEach((q) => g.add(q.s.g));
  const sken = new THREE.Mesh(new THREE.PlaneGeometry(16, 13, 1, 1).rotateX(-P / 2).translate(0, 0, 6.5), ljusmaterial());
  sken.position.set(x, 0.035, z + 0.3);
  sken.renderOrder = 1;
  g.add(sken);
  const hall = vy.ring(1.15, 'klibb', 'hall', kx, 0.05, kz), klick = vy.ring(2, 'skall', 'klick', x, 0.05, z + 2.7), H = new THREE.Vector3(kx + 0.5, 1.5, kz + 0.42), A = new THREE.Vector3(), B = new THREE.Vector3();
  vy.grepp.set('porten', () => ({ p: [ringen.position.x, ringen.position.y - 0.5, ringen.position.z], r: 0.14, ut: 0.5 }));
  let drag = 0, forr = L.ryck;
  vy.uppdatera.push((t, dt) => {
    hjul.borja();
    if (synsVid(vy, z, 46)) {
      const haller = vy.v.hundar[klibb].fast === 'porten', ryck = L.ryck > 0 ? Math.sin(L.ryck * 30) * L.ryck : 0;
      drag += ((haller ? 1 : 0) - drag) * Math.min(1, dt * 9);
      // Ett skall får det att skramla i hela porten, och snö rasar från kanten.
      if (L.ryck > forr) for (let i = 0; i < 10; i++) vy.puff(x + (slump(i, 3) - 0.5) * 5, 3 + slump(i, 4) * 0.6, z + 0.5, '#ffffff', 1, 1.4);
      forr = L.ryck;
      const ut = L.oppen * (b + 0.02);
      for (const { q, s } of halvor) {
        q.position.set(x + s * (ut + Math.abs(ryck) * 0.05), Math.abs(ryck) * 0.05, Z);
        q.rotation.z = s * ryck * 0.02;
        for (const k of [0.55, b - 0.55]) hjul.satt(x + s * (ut + k), 0.37, Z + 0.12, [0, 0, (-s * ut) / 0.37]);
      }
      kugge.rotation.z = L.oppen * 5 + drag * 0.5 + ryck * 0.08;
      ringen.position.set(H.x, H.y - drag * 0.42 - L.oppen * 0.12 + (vy.lockar(kx, kz, 2.8, (k) => k.formaga === 'klibb') && !haller && !L.klar ? Math.sin(t * 5) * 0.05 : 0), H.z);
      const [ned, over] = lank;
      A.set(kx + 0.5, 2.5, kz + 0.28);
      ned.p.forEach((p, i) => p.lerpVectors(A, ringen.position, i / (ned.n - 1)));
      // Från kugghjulet till den vänstra halvan. Den blir kortare för varje ryck.
      A.set(kx + 0.1, 3.2, kz - 0.05);
      B.set(x - ut - 0.12, 3.28, Z + 0.2);
      over.p.forEach((p, i) => { const u = i / (over.n - 1); p.lerpVectors(A, B, u).y -= 4 * (0.12 + (1 - drag) * 0.24) * u * (1 - u) * klam(A.distanceTo(B) / 4); });
      lank.forEach((q) => q.s.satt(q.p, (i) => (i % 2 ? 0.075 : 0.045)));
      (sken.material as THREE.ShaderMaterial).uniforms.w.value = ut;
      const nara = vy.v.hundar.some((h) => Math.abs(h.z - z) < 12);
      hall.rita(t, dt, { visa: !L.klar && nara && !vy.film, nara: vy.lockar(kx, kz, 2.8, (k) => k.formaga === 'klibb'), haller });
      klick.rita(t, dt, { visa: !L.klar && haller && !vy.film, nara: vy.lockar(x, z, 6, (k) => k.formaga === 'skall') });
    }
    hjul.klar();
  });
}

// ---------- Kajen ----------
const snofarg = (h: number) => { const c = new THREE.Color(), ner = new THREE.Color('#c3dcf3'), upp = new THREE.Color('#ffffff'); return (_x: number, y: number) => c.copy(ner).lerp(upp, mjuk(y / h, 0, 0.5)); };
/** En driva: låg och mjuk, i ett stycke. */
const driva = (r: number, h: number, nr: number): G => svarv([[0, -0.1], [r, -0.1], [r * 0.96, h * 0.2], [r * 0.7, h * 0.72], [r * 0.34, h * 0.97], [0, h]], snofarg(h), 22).rotateY(nr);
/** En gran med snö på varje våning, långt bort på andra sidan. */
const gran = (h: number): G[] => [cyl(0.2, 0.28, 1, '#8a5a3c', 8).translate(0, 0.3, 0), svarv([[0, 0.7], ...[0, 1, 2, 3].flatMap((i): [number, number][] => { const r = (h * 0.3) * (1 - i * 0.22), y = 0.7 + i * h * 0.21; return [[r, y], [r * 0.98, y + 0.12], [r * 0.45, y + h * 0.24]]; }), [0, h + 0.5]], (x, y, z) => { const r = Math.hypot(x, z), i = Math.floor((y - 0.7) / (h * 0.21) + 0.01), kant = h * 0.3 * (1 - i * 0.22); return r > kant * 0.8 ? '#7fb5a6' : '#ffffff'; }, 14)];

/** Det som står still ute på kajen: drivorna, snön på sakerna och kroken där kassen hänger. */
export function kajform({ prylar, port: { z: PORT, krok: [hx, hz] } }: Fabriksdata, kasse: { x: number; z: number }): G[] {
  const hogar: [number, number, number, number][] = [[-12.2, -373.4, 2.6, 0.7], [12.4, -373.2, 2.4, 0.62], [-5.4, -372.9, 1.7, 0.26], [6, -372.8, 1.9, 0.28], [-13.2, -379.8, 2.2, 0.6], [13.3, -378.8, 2, 0.55], [12.2, -385, 2, 0.5], [-8.4, -385.2, 1.9, 0.3]];
  return [...hogar.map(([x, z, r, h], i) => driva(r, h, i).translate(x, 0, z)),
    // Mössor av snö på allt som står ute.
    ...prylar.filter((q) => q.z < PORT).map((q) => (q.sort === 'lykta' ? pa(boll(0.3, '#ffffff', 10), q.x - Math.sign(q.x) * 0.62, 3.98, q.z, [0, 0, 0], [1.5, 0.5, 0.8]) : pa(driva(q.r * 0.86, 0.34, q.x), q.x, q.h - 0.06, q.z))),
    // Kroken där kassen hänger: en polkagris med en varm lykta.
    polkaror([[hx, 0, hz], [hx, 2.7, hz], [hx - 0.12, 3.7, hz + 0.1], [hx - 0.8, 4.4, hz + 0.45], [hx - 1.7, 4.35, hz + 0.95], [kasse.x + 0.05, 3.72, kasse.z]], 0.21, { sidor: 13 }), ror([[kasse.x + 0.05, 3.7, kasse.z], [kasse.x + 0.02, 3.4, kasse.z], [kasse.x - 0.1, 3.16, kasse.z], [kasse.x + 0.02, 3.05, kasse.z], [kasse.x + 0.16, 3.16, kasse.z]], 0.06, TON.himmelmork, 14, 8), pa(boll(0.24, TON.gradde, 12), kasse.x + 0.05, 3.72, kasse.z),
    driva(1.1, 0.36, 1).translate(hx + 0.2, 0, hz - 0.1), pa(boll(0.42, '#ffffff', 12), hx - 1.15, 4.66, hz + 0.66, [0, 0.45, 0.1], [1.7, 0.36, 0.8]),
    ror([[hx + 0.1, 2.9, hz + 0.1], [hx + 0.55, 3.06, hz + 0.24], [hx + 0.9, 2.86, hz + 0.32]], 0.06, TON.rod, 8, 8), pa(boll(0.32, '#ffe9a0', 14), hx + 0.92, 2.44, hz + 0.33), pa(cyl(0.12, 0.26, 0.16, TON.rod, 12), hx + 0.92, 2.76, hz + 0.33)];
}
function kajen(vy: Varldsvy, f: Fabriken, pensel: Pensel) {
  const { x: X, z: PORT } = f.porten.d;
  pensel.stort(PORT - 10, ...kajform(f.data, vy.v.bana.sak!));
  // På andra sidan snöfältet: vita kullar och granar som försvinner i diset.
  pensel.stort(PORT - 34, ...([[-19, -404, 9, 3.2], [-4, -409, 11, 3.6], [15, -405, 10, 3], [28, -398, 8, 3.4], [-31, -396, 8, 3.6]] as const).map(([x, z, r, h], i) => driva(r, h + 1.2, i).translate(x, -1.2, z)), ...([[-22, -400, 5.4], [-15.4, -402, 4.2], [-8.6, -404.6, 5], [-1.4, -406, 3.8], [8.4, -402.6, 4.6], [13, -400.4, 5.8], [19.4, -402, 4.4], [25, -395, 5.2]] as const).flatMap(([x, z, h], i) => gran(h).map((q) => q.rotateY(i).translate(x, 0.9, z))));
  // Snön singlar ner ute, och blåser in genom porten när den öppnas.
  const N = 130, INNE = 46, flingor = new Skara(vy, boll(0.07, '#ffffff', 7), N + INNE, { kant: 0, skugga: false, material: new THREE.MeshBasicMaterial({ color: '#ffffff' }) }), RUND = (v: number, l: number) => ((v % l) + l) % l;
  let oppen = f.porten.oppen;
  vy.uppdatera.push((t, dt) => {
    // Den hänger tills hundarna hittar den. Då hoppar den av kroken och landar på marken.
    if (hangande) hangande.position.y += ((vy.v.sakHittad ? -BOTTEN : 0) - hangande.position.y) * Math.min(1, dt * 7);
    flingor.borja();
    if (synsVid(vy, PORT - 8, 40, 30)) {
      for (let i = 0; i < N; i++) {
        const v = 0.7 + slump(i, 1) * 0.7, z = PORT - 1.4 - slump(i, 2) * 26, y = 8.5 - RUND(t * v + slump(i, 3) * 9, 9), x = RUND(slump(i, 4) * 34 + t * 0.55 + Math.sin(t * 0.8 + i) * 0.6, 34) - 17;
        if (y > 0) flingor.satt(x, y, z, [0, 0, 0], 0.7 + slump(i, 5) * 0.8);
      }
      oppen += (f.porten.oppen - oppen) * Math.min(1, dt * 2);
      for (let i = 0; oppen > 0.02 && i < INNE; i++) {
        const u = RUND(t * (0.16 + slump(i, 6) * 0.1) + slump(i, 7), 1), w = f.porten.d.b * oppen, s = (slump(i, 8) * 2 - 1) * (w + u * 5);
        flingor.satt(X + s + Math.sin(t * 2 + i) * 0.25, 0.1 + (1 - u) * (0.4 + slump(i, 9) * 2.6) + Math.sin(u * 7 + i) * 0.18, PORT + 0.4 + u * 12.5, [0, 0, 0], (0.6 + slump(i, 5) * 0.7) * oppen * Math.min(1, (1 - u) * 5));
      }
    }
    flingor.klar();
  });
}

// ---------- Kassen ----------
/** Kassen som syns just nu, och hur högt över marken den hänger. */
let hangande: THREE.Object3D | null = null;
const BOTTEN = 0.12;
/** Husses tygkasse, blåvitrandig och full av godis. Den hänger i sina handtag, med undersidan en bit över marken. */
export function kassen(): { form: THREE.Object3D; vrid: number } {
  const BLA = '#2a62a8', VIT = '#fffaf0', MORK = '#1f3f68', N = 44, rad = (w: number, d: number, y: number, bukt = 0): P3[] => Array.from({ length: N }, (_, i) => { const a = (i / N) * 2 * P, c = Math.cos(a), s = Math.sin(a), k = (Math.abs(c) ** 3.2 + Math.abs(s) ** 3.2) ** (-1 / 3.2); return [c * k * w, y + bukt * (c * c - 0.5), s * k * d * (1 + 0.1 * c * c)]; });
  const Y = [[0.12, 0.1, 0.5], [0.42, 0.24, 0.5], [0.56, 0.34, 0.56], [0.6, 0.39, 0.7], [0.62, 0.41, 0.9], [0.62, 0.4, 1.1], [0.61, 0.36, 1.3], [0.6, 0.31, 1.48], [0.61, 0.28, 1.62], [0.62, 0.27, 1.72]] as const;
  // Fler rader så att ränderna får skarpa kanter.
  const RAND = 0.155, rader: P3[][] = [], kurva = new THREE.CatmullRomCurve3(Y.map(([w, d, y]) => new THREE.Vector3(w, d, y)));
  for (let i = 0; i <= 60; i++) { const { x, y, z } = kurva.getPoint(i / 60); rader.push(rad(x, y, z, z > 1.2 ? 0.16 * mjuk(z, 1.2, 1.72) : 0)); }
  rader.push(rad(0.57, 0.22, 1.71, 0.16), rad(0.5, 0.18, 1.45, 0.1), rad(0.02, 0.02, 1.36));
  const tyg = farga(hud(rader, true, false), (x, y, z) => { const inne = Math.abs(z) < 0.2 && Math.abs(x) < 0.52 && y > 1.3; const v = y - (y > 1.2 ? 0.16 * mjuk(y, 1.2, 1.72) * ((x / 0.62) ** 2 - 0.5) : 0); return inne ? MORK : v > 1.62 ? MORK : Math.floor(v / RAND) % 2 ? BLA : VIT; });
  const handtag = (s: number): G => ror([[-0.34, 1.42, s * 0.36], [-0.33, 1.7, s * 0.3], [-0.24, 2.05, s * 0.16], [-0.09, 2.3, s * 0.05], [0.04, 2.34, s * 0.03], [0.17, 2.26, s * 0.06], [0.28, 2.02, s * 0.16], [0.34, 1.7, s * 0.3], [0.35, 1.42, s * 0.36]], 0.05, MORK, 34, 8);
  const form = sak(ihop([
    tyg, handtag(1), handtag(-1), ...[-1, 1].flatMap((s) => [-0.34, 0.35].map((x) => pa(boll(0.075, VIT, 8), x, 1.46, s * 0.37, [0, 0, 0], [1, 1, 0.5]))),
    // Det som sticker upp ur kassen.
    pa(polkaror([[0, 0, 0], [0, 0.6, 0], [0.05, 0.78, 0], [0.2, 0.86, 0], [0.33, 0.76, 0], [0.35, 0.64, 0]], 0.065, { sidor: 10, steg: 0.12 }), -0.5, 1.38, -0.02, [0.05, 0.3, 0.2]), pa(cyl(0.03, 0.03, 0.5, TON.gradde, 7), 0.44, 1.7, 0.02, [0, 0, -0.16]), pa(virvel(0.23, 0.13, { farger: ['#5fc7a2', TON.gradde] }), 0.5, 2.08, 0.02, [0, 0.2, -0.16]),
    ...([[-0.12, '#ff8fab'], [0.12, '#ffd257'], [0.3, '#b48cf2']] as const).map(([x, c]) => pa(boll(0.15, c, 12), x, 1.68, 0.03)),
  ]), 0.032);
  hangande = form;
  return { form, vrid: 0.16 };
}

export function kajvy(vy: Varldsvy, f: Fabriken, pensel: Pensel) {
  portvy(vy, f, pensel);
  kajen(vy, f, pensel);
  skymning(vy, f);
}
