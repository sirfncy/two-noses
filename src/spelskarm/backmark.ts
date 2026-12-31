import * as THREE from 'three';
import { brus } from '../karaktarer/pals';
import { hojdlinje } from '../regler/slade';
import { BACKEN, FJALL } from '../varldar/norrskensfjallet';
import { mattlinje, type Markbit, type Slag } from './fjallmark';

/** Fjällsidan där lavinen går, dalen under molnen och backen där liften går upp: en enda yta med snövallar på sidorna. Den ligger för sig, så att den långa backen blir billig att bygga och rita. */
const klam = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mjukt = (a: number, b: number, x: number) => { const t = klam((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const { lavin: L, lift: U } = FJALL;
/** Från kanten där den börjar till platån där liften slutar. */
export const BACKENS = [L.start - 0.6, U.topp - 1] as const;
export const SPRICKOR = L.hinder.filter((q) => q.typ === 'spricka').map((q) => q.z);

/** Hur långt sprickan `k` ringlar sig åt sidan vid `x`. */
const ringel = (x: number, k: number) => (brus(x * 0.7, k, 2) - 0.5) * (0.35 + mjukt(4, 8, Math.abs(x)) * 2.2);
/** Markens rader följer sprickan när den ringlar sig, annars blir kanten hackig. */
function raden(x: number, z: number) {
  const k = SPRICKOR.find((q) => Math.abs(q - z) < 5);
  return k === undefined ? z : z - ringel(x, k) * (1 - mjukt(1.2, 5, Math.abs(z - k)));
}
/** Hur djup sprickan är här. Mitt i backen är den rak, och ute vid vallarna ringlar den sig och tar slut. */
function sprickan(x: number, z: number) {
  const k = SPRICKOR.find((q) => Math.abs(q - z) < 3);
  if (k === undefined) return 0;
  const u = Math.abs(x), zz = z + ringel(x, k);
  return 1.9 * (1 - mjukt(0.42, 0.86, Math.abs(zz - k))) * (1 - mjukt(6.4, 8.6, u));
}
/** Marken i backen, i dalen och under liften. Mitt i är den precis så hög som reglerna säger. */
export function backtopp(x: number, z: number) {
  const u = Math.abs(x), s = Math.sign(x), dal = mjukt(L.mur + 2, L.mur - 4, z) * mjukt(U.bas - 12, U.bas - 2, z), lift = mjukt(U.bas - 2, U.bas - 14, z);
  const start = 5.3 + dal * 8 + lift * 0.4 + (brus(z * 0.16, 4, s * 3) - 0.5) * 1.6 * (1 - dal), ut = Math.max(0, u - start), hog = 2.7 + lift * 0.4 + brus(z * 0.12, 2, s * 5) * 2.6;
  const vall = mjukt(0, 5.6, ut) * hog + ut * 0.13 + mjukt(0.4, 3, ut) * (brus(x * 0.33, 6, z * 0.33) - 0.5) * 1.5;
  return hojdlinje(BACKEN, z) + vall * mjukt(BACKENS[0], BACKENS[0] - 7, z) * mjukt(BACKENS[1], BACKENS[1] + 9, z) - sprickan(x, z);
}

/** Bygger ytan i bitar, med raderna närmast först, precis som `markbitar`. */
export function backbitar(slag: Slag, langd = 38): Markbit[] {
  const X: number[] = [], ut: Markbit[] = [], [z0, z1] = [BACKENS[0] + 0.5, BACKENS[1] - 0.5], Z: number[] = [];
  for (let x = 0, s = 0.55; x < 42; x += s, s = x < 8 ? 0.55 : Math.min(3.4, s * 1.12)) X.push(x);
  const kol = [...X.slice(1).reverse().map((x) => -x), ...X], nx = kol.length;
  for (let z = z0; z > z1; z -= SPRICKOR.some((q) => z < q + 1.5 && z > q - 1.4) ? 0.17 : 0.66) Z.push(z);
  Z.push(z1);
  for (let a = 0; a < Z.length - 1; ) {
    let b = a + 1;
    while (b < Z.length - 1 && Z[a] - Z[b] < langd) b++;
    const P: number[] = [], N: number[] = [], S: number[] = [], I: number[] = [], e = 0.24;
    for (let j = a; j <= b; j++) for (const x of kol) {
      // Avsatserna i båda ändar har en rundad kant. Den ska ligga under backens yta, annars syns den som ett streck tvärs över snön.
      const z = raden(x, Z[j]), y = backtopp(x, z) + 0.03 * Math.max(mjukt(z0 - 2, z0 - 1, z), mjukt(z1 + 2, z1 + 1, z)), n = new THREE.Vector3(backtopp(x - e, z) - backtopp(x + e, z), 2 * e, backtopp(x, z - e) - backtopp(x, z + e)).normalize();
      P.push(x, y, z);
      N.push(n.x, n.y, n.z);
      const q = slag(x, y, z, n.y);
      S.push(q[0], Math.max(q[1], klam(sprickan(x, z) / 0.95, 0, 2)), q[2], q[3]);
    }
    for (let j = 1; j <= b - a; j++) for (let i = 1; i < nx; i++) { const q = j * nx + i; I.push(q - nx - 1, q - nx, q - 1, q - nx, q, q - 1); }
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(P, 3)).setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)).setIndex(I);
    g.setAttribute('kontur', g.attributes.normal).setAttribute('slag', new THREE.Float32BufferAttribute(S, 4)).setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(P.length).fill(1), 3));
    const kanter = new THREE.BufferGeometry().setAttribute('position', g.attributes.position).setAttribute('normal', g.attributes.normal).setAttribute('kontur', g.attributes.normal);
    kanter.setIndex(I.filter((_, q) => { const f = q - (q % 3); return [0, 1, 2].some((k) => N[I[f + k] * 3 + 1] < 0.9); }));
    // Snövallarna på sidorna är mjuka och runda. Där blev linjen längs åsen flera lösa streck, så den tonar ut åt sidorna.
    mattlinje(kanter, (x) => 1 - mjukt(7, 9.5, Math.abs(x)));
    ut.push({ g, kanter, z: (Z[a] + Z[b]) / 2, d: Z[a] - Z[b] });
    a = b;
  }
  return ut;
}
