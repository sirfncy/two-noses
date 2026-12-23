import * as THREE from 'three';
import type { Bana } from '../regler/bana';
import { SKOGEN } from '../varldar/bokskogen';
import { barnstenen } from './barnsten';
import { eldflugorna } from './eldflugor';
import { slump } from './former';
import type { Bilden, Kapitelvy } from './kapitelvy';
import { LANDSKAP } from './landskap';
import { lianporten, tofsar } from './lianport';
import { mossan } from './mossan';
import { ravinen } from './ravinen';
import { rotterna } from './rotter';
import { ljusfront, Sken } from './skogsljus';
import { himlen } from './skogshimmel';
import { igelkotten, lovhogarna } from './skogshyss';
import { skogsfilmen, skogskameran } from './skogskamera';
import { nattljud, skogshandelse } from './skogsljud';
import { skogsmarken, tillStigen, type Upptaget } from './skogsmark';
import { hisstecknet, palsen, paraplyet, roksvampar, smasvampar, stigarna, tonsvampar } from './svampar';
import { jatteugglan } from './uggla';
import type { Varldsvy } from './varldsvy';
import { vattenfallet } from './vattenfall';

/** Bilden av Lysande bokskogen. Varje del har sin egen fil, och den här kopplar ihop dem. */

/** Allt som behövs i spelet har luft omkring sig: där växer det inget. */
function upptagna(b: Bana): Upptaget {
  const { stigar, stammar, fall, paraply, par, uggla, lov, puffar, igelkott: { fran, till }, toner, BOKEN, HIDET, HALL, FICKAN, RAMP, ROTTER, PORT, DAMM } = SKOGEN, u: Upptaget = [];
  const linje = (x0: number, z0: number, x1: number, z1: number, r: number) => { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0)); for (let i = 0; i <= n; i++) u.push([x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n, r]); };
  for (const q of stigar) u.push(...(q.klocka ? [[...q.klocka, 1.9] as [number, number, number]] : []), ...(q.badd ? [q.badd] : []), ...q.hattar.map((h): [number, number, number] => [h.x, h.z, h.r + 0.2]));
  for (const q of stammar) u.push([...q.fot, 1.3], [...q.ned, 1], ...q.under.map((p): [number, number, number] => [...p, 0.8]), ...(q.bro ? [q.bro.fran, q.bro.till].map((p): [number, number, number] => [p[0], p[2], 1.7]) : []));
  for (const q of par) for (const l of q.lyktor) u.push([l.x, l.z, 1.4], ...(l.ranka ? [[l.ranka.x, l.ranka.z, 1.3] as [number, number, number]] : []));
  for (const z of [PORT.z, ...par.flatMap((q) => (q.port ? [q.port.z] : []))]) linje(-14, z, 14, z, 1.1);
  for (const q of ROTTER) linje(q.x0, q.z, q.x1, q.z, 0.9);
  linje(...RAMP.fran, ...RAMP.till, 0.9);
  // I dammen växer bara det som hör hemma i vatten.
  for (let z = DAMM.z0 - 1.2; z > DAMM.z1; z -= 2.4) linje(DAMM.x0 + 1.2, z, 24, z, 1.7);
  linje(...fran, ...till, 0.6);
  u.push([fall.x, fall.z - 1.4, 4], [fall.gren.x, fall.gren.z, 1.4], [paraply.x, paraply.z, 2.5], [BOKEN.x, BOKEN.z, 2.9], [HIDET.x, HIDET.z, 2.9], [HALL.x, HALL.z, 2.3], [FICKAN.x, FICKAN.z, 4.2], [uggla.x, uggla.z + 2, 7]);
  u.push(...toner.map((q): [number, number, number] => [q.x, q.z, q.r + 0.2]), ...lov, ...puffar.map(([x, z, r]): [number, number, number] => [x, z, r + 0.35]), ...uggla.spar.map(([x, z]): [number, number, number] => [x, z, 0.9]));
  u.push(...b.skalar.map((q): [number, number, number] => [q.x, q.z, 1.2]), ...b.godis.filter((q) => q.y < 1.2).map((q): [number, number, number] => [q.x, q.z, 0.45]), ...(b.sak ? [[b.sak.x, b.sak.z, 2] as [number, number, number]] : []));
  return u;
}
/** De små svamparna växer i kanten av stigen, som gatlyktor, och runt stammarnas rötter. */
function smaPlatser(b: Bana, upptaget: Upptaget) {
  const ut: [number, number, number][] = [], ledigt = (x: number, z: number, r: number) => [...upptaget, ...ut].every(([ux, uz, ur]) => Math.hypot(ux - x, uz - z) > ur * 0.8 + r);
  for (const q of b.runda) if (q.typ === 'bok' && q.r < 2) for (const s of [-1, 1]) { const x = q.x + s * (q.r * 0.9 + 0.35), z = q.z + q.r * 0.8 + 0.3; if (ledigt(x, z, 0.3)) ut.push([x, z, 1 + slump(x, z) * 0.45]); }
  let n = 0;
  for (const [z0, z1] of [[9, -33], [-59, -66], [-91, -119], [-130, -161], [-176, -260], [-268, -315], [-406, -432]]) for (let z = z0; z > z1; z -= 1.9) {
    const s = n++ % 2 ? 1 : -1;
    for (let k = 0; k < 9; k++) {
      const x = s * (0.6 + slump(n, k) * 10.5), pz = z - slump(n, k + 20) * 1.4, d = tillStigen(x, pz);
      if (d < 0.35 || d > 1.5 || !ledigt(x, pz, 0.35)) continue;
      ut.push([x, pz, 0.75 + slump(n, k + 9) * 0.5]);
      break;
    }
  }
  return ut;
}

/**
 * Ett prov av varje material, ugglan och allt som syns under flygturen ritas en gång när skogen är ny, så litet att det inte märks. Då ligger det redan
 * i grafikkortet när det behövs, och bilden stannar inte till när hon vaknar och dimman lättar. Det sker medan ljuset ändå täcker bygget.
 */
function varmUpp({ rot, bitar }: Varldsvy, { scen, kam }: Bilden) {
  const allt = new THREE.Group(), syns = new Set<THREE.Object3D>(), langsVagen = new Set<THREE.Object3D>(), prov = new Set<string>();
  scen.traverseVisible((o) => syns.add(o));
  // Skogen fram till ugglan kommer en bit i taget medan man går.
  for (const q of bitar) if (q.z > -290) q.g.traverse((o) => langsVagen.add(o));
  scen.traverse((o) => {
    if (!(o instanceof THREE.Mesh || o instanceof THREE.Sprite) || (syns.has(o) && !o.frustumCulled)) return;
    const flera = o instanceof THREE.InstancedMesh, sort = `${(o.material as THREE.Material).uuid} ${flera}`;
    if (langsVagen.has(o) && prov.has(sort)) return;
    prov.add(sort);
    const q = o instanceof THREE.Sprite ? new THREE.Sprite(o.material) : flera ? new THREE.InstancedMesh(o.geometry, o.material, 1) : new THREE.Mesh(o.geometry, o.material);
    if (flera) Object.assign(q, { instanceMatrix: o.instanceMatrix, instanceColor: o.instanceColor });
    q.receiveShadow = o.receiveShadow;
    q.frustumCulled = false;
    allt.add(q);
  });
  kam.getWorldDirection(allt.position).multiplyScalar(20).add(kam.position);
  allt.scale.setScalar(1e-5);
  rot.add(allt);
  return () => void rot.remove(allt);
}

/** Det som ritas när hundarna redan står på sin plats i bilden. */
let kall = false, svalna: (() => void) | null = null;
let paHundarna: ((bild: Bilden, t: number) => void)[] = [];
export const skogsvyn: Kapitelvy = {
  egenLuft: true,
  // Gräsgrönt lyser i natten. Här är det mossa som yr.
  moln: { duns: ['#7db8ad', 8, 3] },
  bygg(vy, b, pensel) {
    kall = true;
    const ljus = new Sken(vy), upptaget = upptagna(b);
    smasvampar(vy, ljus, smaPlatser(b, upptaget));
    skogsmarken(vy, b, pensel, upptaget);
    rotterna(pensel);
    stigarna(vy, ljus);
    hisstecknet(vy);
    roksvampar(vy, ljus);
    tonsvampar(vy, ljus);
    paraplyet(vy, ljus);
    barnstenen(vy, ljus, pensel);
    tofsar(vy, ljus, [lianporten(vy, pensel), vattenfallet(vy, ljus, pensel), eldflugorna(vy, ljus, pensel)]);
    lovhogarna(vy, pensel);
    igelkotten(vy);
    const ugglan = jatteugglan(vy, ljus, pensel);
    ravinen(vy, ljus, ugglan.nu);
    himlen(vy);
    // Ljuset ur vattenskålen byggs annars först vid första klunken. Här tänds det djupt under marken, där ingen ser det.
    vy.strale(0, -60, 0);
    const natten = nattljud(vy, ugglan);
    paHundarna = [palsen(vy, ljus), (_bild, t) => natten(t)];
  },
  block: () => true,
  handelse: skogshandelse,
  sak: () => ({ form: mossan(), vrid: -0.5 }),
  kamera: skogskameran,
  rita(vy, bild, t) {
    paHundarna.forEach((f) => f(bild, t));
    // I scenen före kapitlet är natten mörkare tills svamparna tänds.
    bild.sol.intensity = LANDSKAP.skog.sol[1] * (1 - 0.34 * ljusfront.skumt);
    bild.luft.intensity = LANDSKAP.skog.luft[2] * (1 - 0.26 * ljusfront.skumt);
    skogsfilmen(vy, bild);
    svalna?.();
    svalna = kall ? varmUpp(vy, bild) : null;
    kall = false;
  },
};
