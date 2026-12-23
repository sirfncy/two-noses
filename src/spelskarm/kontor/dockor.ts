import * as THREE from 'three';
import { ihop, kantad, kontur, konturform, malat } from '../former';
import { klam, mjuk } from '../kameravag';
import type { Person } from '../manniskor';
import type { G, V3 } from './form';
import { glesare } from './vaskan';

/** Människorna i slutscenen som dockor: en ställning för kroppen, händer som når det de ska hålla i, och allt i ett enda ritanrop. */
const V = THREE.Vector3;

// ---------- En ställning ----------
export interface Stallning {
  /** Var den står, och åt vilket håll. */
  x: number; y: number; z: number; vrid: number;
  /** Överkroppen: framåt, vridning och åt sidan. */
  fram: number; sno: number; luta: number;
  /** Huvudet: nicka ner, titta åt sidan och på sned. */
  nick: number; titt: number; sned: number;
  /** Höfter och knän, höger och vänster, och hur långt isär benen är. */
  h0: number; h1: number; k0: number; k1: number; isar: number;
  /** Kjolens längd och vidd när den som har den sitter på huk. */
  kjol: number; vidd: number;
  /** Hur öppen munnen är, och hur mycket den blundar. */
  mun: number; blund: number;
}
export const RAK: Stallning = { x: 0, y: 0, z: 0, vrid: 0, fram: 0, sno: 0, luta: 0, nick: 0, titt: 0, sned: 0, h0: 0, h1: 0, k0: 0, k1: 0, isar: 0, kjol: 1, vidd: 1, mun: 0, blund: 0 };
/** När något börjar ändras, hur lång tid det tar och vart det är på väg. `studs` ger en liten sväng förbi målet. */
export type Andring<T> = readonly [t: number, langd: number, till: Partial<T>, studs?: boolean];
/** 0 till 1 med en liten sväng förbi. */
const over = (f: number) => (f <= 0 ? 0 : f >= 1 ? 1 : 1 - Math.exp(-5.5 * f) * Math.cos(f * 7.5) * (1 - f));
export function stallning<T extends object>(bas: T, andringar: readonly Andring<T>[], t: number): T {
  const ut = { ...bas } as Record<string, number>;
  for (const [t0, langd, till, studs] of andringar) {
    if (t <= t0) continue;
    const f = studs ? over(klam((t - t0) / langd)) : mjuk(t, t0, t0 + langd);
    for (const k in till) ut[k] += ((till as Record<string, number>)[k] - ut[k]) * f;
  }
  return ut as T;
}

// ---------- Händerna ----------
/** Vart en hand ska: en punkt på den egna kroppen, räknad från höften, eller en punkt i rummet. */
export type Handmal = { kropp: V3 } | { rum: () => THREE.Vector3 };
export type Handsteg = readonly [t: number, langd: number, mal: Handmal];
const [S, T, U, A, B, W] = Array.from({ length: 6 }, () => new V()), [q0, q1] = [new THREE.Quaternion(), new THREE.Quaternion()];

export class Docka {
  /** Där handen är räknat från armbågen, och armbågen räknat från axeln. */
  private arm: { e: THREE.Vector3; h: THREE.Vector3; e0: THREE.Vector3; h0: THREE.Vector3 }[];
  /** Hur långt ner den har sjunkit ihop i andningen. */
  private fro: number;
  constructor(readonly p: Person, hand: V3, private pol: V3 = [0.75, -0.55, -0.35], fro = 0) {
    this.fro = fro;
    this.arm = p.underarmar.map((u, i) => {
      const e = u.position.clone(), h = new V(hand[0] * (i ? 1 : -1), hand[1], hand[2]);
      return { e, h, e0: e.clone().normalize(), h0: h.clone().normalize() };
    });
  }
  /** Ställer kroppen. `t` ger andningen och blinkningarna. */
  stall(s: Stallning, t: number) {
    const { p } = this, a = Math.sin(t * 2.1 + this.fro * 2);
    p.g.position.set(s.x, s.y, s.z);
    p.g.rotation.set(0, s.vrid, 0);
    p.over.rotation.set(s.fram + a * 0.012, s.sno, s.luta);
    p.over.scale.y = 1 + a * 0.007;
    p.huvud.rotation.set(s.nick - a * 0.01, s.titt, s.sned);
    p.ben.forEach((b, i) => b.rotation.set(i ? s.h1 : s.h0, 0, (i ? 1 : -1) * s.isar));
    p.vader.forEach((b, i) => (b.rotation.x = i ? s.k1 : s.k0));
    if (p.kjol) p.kjol.scale.set(s.vidd, s.kjol, s.vidd);
    const blink = (t * 0.33 + this.fro * 0.37) % 1 < 0.04;
    p.ogon.scale.y = blink ? 0.12 : 1 - 0.88 * klam(s.blund);
    p.mun.visible = s.mun > 0.08;
    p.mun.scale.set(0.8 + 0.25 * klam(s.mun), 0.2 + s.mun * 0.95, 1);
  }
  /** Var handen är nu, i den förälders mått som `rum` har. */
  hand(i: 0 | 1, rum: THREE.Object3D, ut = new V()) {
    return rum.worldToLocal(this.p.underarmar[i].localToWorld(ut.copy(this.arm[i].h)));
  }
  /** Sträcker en hand dit den ska. Armbågen pekar utåt och nedåt. */
  nar(i: 0 | 1, steg: readonly Handsteg[], t: number, rum: THREE.Object3D) {
    const { p } = this, { e, h, e0, h0 } = this.arm[i], arm = p.armar[i], under = p.underarmar[i];
    p.over.updateWorldMatrix(true, false);
    T.set(0, 0, 0);
    let forst = true;
    for (const [t0, langd, mal] of steg) {
      if (!forst && t <= t0) continue;
      if ('kropp' in mal) A.set(...mal.kropp);
      else p.over.worldToLocal(rum.localToWorld(A.copy(mal.rum())));
      T.lerp(A, forst ? 1 : mjuk(t, t0, t0 + langd));
      forst = false;
    }
    S.copy(arm.position);
    U.copy(T).sub(S);
    const l1 = e.length(), l2 = h.length(), d = klam(U.length(), Math.abs(l1 - l2) + 0.02, (l1 + l2) * 0.995);
    U.normalize();
    const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), ut = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    B.set(this.pol[0] * (i ? 1 : -1), this.pol[1], this.pol[2]);
    B.addScaledVector(U, -B.dot(U)).normalize();
    // Armbågen, räknad från axeln.
    W.copy(U).multiplyScalar(a).addScaledVector(B, ut);
    arm.quaternion.copy(q0.setFromUnitVectors(e0, A.copy(W).normalize()));
    A.copy(U).multiplyScalar(d).sub(W).normalize().applyQuaternion(q1.copy(q0).invert());
    under.quaternion.setFromUnitVectors(h0, A);
  }
}

/** En likadan människa till, som delar på samma former. Den tas innan originalet har rört sig. */
export function tvilling(p: Person): Person {
  const g = p.g.clone(), fran: THREE.Object3D[] = [], till: THREE.Object3D[] = [];
  p.g.traverse((o) => fran.push(o));
  g.traverse((o) => till.push(o));
  const samma = <T extends THREE.Object3D>(o: T) => till[fran.indexOf(o)] as T, alla = <T extends THREE.Object3D>(o: T[]) => o.map(samma);
  return { ...p, g, over: samma(p.over), huvud: samma(p.huvud), armar: alla(p.armar), underarmar: alla(p.underarmar), ben: alla(p.ben), vader: alla(p.vader), kjol: p.kjol && samma(p.kjol), ogon: samma(p.ogon), mun: samma(p.mun) };
}

// ---------- Allt i ett ritanrop ----------
const BORTA = new THREE.Matrix4().makeScale(0, 0, 0);
class Leder extends THREE.Skeleton {
  constructor(private led: THREE.Object3D[]) { super(led.map(() => new THREE.Bone()), led.map(() => new THREE.Matrix4())); }
  override update() {
    this.led.forEach((led, i) => {
      let p: THREE.Object3D | null = led;
      while (p?.visible) p = p.parent;
      (p ? BORTA : led.matrixWorld).toArray(this.boneMatrices as unknown as number[], i * 16);
    });
    if (this.boneTexture) this.boneTexture.needsUpdate = true;
  }
}
/** Sådant som ritas i den gemensamma formen ligger kvar i scenen som osynliga leder, på ett eget lager. */
const LEDLAGER = 9;
/** Så grov är människornas skugga, i meter. */
const SKUGGRUTA = 0.09;
/**
 * Slår ihop allt i `rot` till en enda form med en gemensam kontur. Delarna flyttas precis som förut, och grafikkortet ritar formen där de står.
 * `ruta` svarar hur grov en form får bli, i meter, så att små blommor och tyg inte väger mer än de syns.
 */
export function iEtt(rot: THREE.Object3D[], kant = 0.03, ruta: (m: THREE.Mesh, trianglar: number) => number = () => 0): THREE.Group {
  const former: { g: G; sist: boolean; skala: number }[] = [], leder: THREE.Object3D[] = [], goms = (o: THREE.Object3D | null): boolean => !!o && (!!o.userData.goms || goms(o.parent));
  for (const o of rot) o.traverse((m) => {
    if (!(m instanceof THREE.Mesh)) return;
    m.layers.set(LEDLAGER);
    if (m.userData.kontur) return;
    // Konturen ligger bredvid formen i samma grupp.
    const linje = [...(m.parent?.children ?? []), ...m.children].find((q) => q instanceof THREE.Mesh && (q.userData.kontur || q.material instanceof THREE.ShaderMaterial)) as THREE.Mesh | undefined;
    const tjock = linje ? tjocklek(linje) : 0, grov = ruta(m, antal(m.geometry));
    let g = konturform(m.geometry as G).clone() as G;
    for (const namn of Object.keys(g.attributes)) if (!['position', 'normal', 'color', 'kontur'].includes(namn)) g.deleteAttribute(namn);
    if (grov) g = glesare(g, grov);
    g = kantad(g, tjock / kant);
    const n = g.attributes.position.count, nr = leder.length;
    const led = new Uint16Array(n * 4), vikt = new Uint8Array(n * 4);
    for (let i = 0; i < n * 4; i += 4) (led[i] = nr), (vikt[i] = 255);
    g.setAttribute('skinIndex', new THREE.BufferAttribute(led, 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(vikt, 4, true));
    former.push({ g, sist: goms(m), skala: m.getWorldScale(new V()).x });
    leder.push(m);
  });
  // Det som är märkt med `goms` ligger sist i formen, så att `lattare()` kan låta bli att rita det.
  former.sort((a, b) => +a.sist - +b.sist);
  const form = ihop(former.map((q) => q.g)), skelett = new Leder(leder), ut = new THREE.Group();
  ut.userData.syns = former.reduce((n, q) => n + (q.sist ? 0 : q.g.index!.count), 0);
  ut.userData.hela = form.index!.count;
  for (const m of [new THREE.SkinnedMesh(form, malat), new THREE.SkinnedMesh(form, kontur(kant))]) {
    m.bind(skelett, new THREE.Matrix4());
    m.frustumCulled = false;
    ut.add(m);
  }
  const [kropp, linje] = ut.children as THREE.Mesh[], del = form.attributes.skinIndex, skala = new Float32Array(leder.length);
  for (const q of former) skala[q.g.attributes.skinIndex.getX(0)] = q.skala;
  kropp.castShadow = true;
  enklareSkugga(kropp, (i) => [SKUGGRUTA / skala[del.getX(i)], del.getX(i)]);
  linje.userData.kontur = true;
  return ut;
}
/** Ritar bara det som inte är märkt med `goms`, och utan skugga. För den som sitter i en bil där benen ändå inte syns. */
export function lattare(skinn: THREE.Object3D, pa: boolean) {
  for (const m of skinn.children as THREE.Mesh[]) m.geometry.setDrawRange(0, pa ? skinn.userData.syns : skinn.userData.hela), (m.castShadow = !pa && !m.userData.kontur);
}
const antal = (g: THREE.BufferGeometry) => (g.index?.count ?? g.attributes.position.count) / 3;
/** Så tjock linje ritar `kontur()`. */
const tjocklek = (m: THREE.Mesh) => ((m.material as THREE.ShaderMaterial).uniforms?.kbredd?.value as number | undefined) ?? 0;
/**
 * Skuggan behöver inte alla trianglar. Den får en egen, enklare uppsättning som ligger sist i samma form och är gjord av formens egna hörn: de som ligger i samma lilla ruta blir ett.
 * `ruta` svarar hur stor rutan är kring ett hörn, och vilken del hörnet hör till.
 */
export function enklareSkugga(m: THREE.Mesh, ruta: (horn: number) => readonly [storlek: number, del: number]) {
  const g = m.geometry, p = g.attributes.position, ix = g.index!, hela = ix.count, celler = new Map<number, number>(), forst: number[] = [], ut: number[] = [], sett = new Set<number>();
  // Vilken ruta hörnet ligger i. Delen och rutans tre tal packas i ett enda.
  const vilken = new Int32Array(p.count).fill(-1), cell = (i: number) => {
    if (vilken[i] >= 0) return vilken[i];
    const [r, del] = ruta(i), nyckel = ((del * 4096 + Math.round(p.getX(i) / r) + 2048) * 4096 + Math.round(p.getY(i) / r) + 2048) * 4096 + Math.round(p.getZ(i) / r) + 2048;
    let q = celler.get(nyckel);
    if (q === undefined) celler.set(nyckel, (q = forst.push(i) - 1));
    return (vilken[i] = q);
  };
  for (let i = 0; i < hela; i += 3) {
    const a = cell(ix.getX(i)), b = cell(ix.getX(i + 1)), c = cell(ix.getX(i + 2));
    if (a === b || b === c || a === c) continue;
    const lag = Math.min(a, b, c), hog = Math.max(a, b, c), samma = (lag * 131072 + (a + b + c - lag - hog)) * 131072 + hog;
    if (sett.has(samma)) continue;
    sett.add(samma);
    ut.push(forst[a], forst[b], forst[c]);
  }
  const alla = new Uint32Array(hela + ut.length);
  alla.set(ix.array);
  alla.set(ut, hela);
  g.setIndex(new THREE.BufferAttribute(alla, 1));
  g.setDrawRange(0, hela);
  skuggspann(m, hela, ut.length);
}
/** Ligger för sig, så att skuggan inte minns allt som räknades ut ovanför. */
function skuggspann(m: THREE.Mesh, hela: number, skugga: number) {
  const g = m.geometry;
  let forr = hela;
  m.onBeforeShadow = () => { forr = g.drawRange.count; g.setDrawRange(hela, skugga); };
  m.onAfterShadow = () => g.setDrawRange(0, forr);
}
