import * as THREE from 'three';
import { BO } from '../regler/bana';
import type { Varld } from '../regler/varld';
import { BRUS, malatMaterial, recepten } from './former';
import { framfor } from './kontor/snitt';

/**
 * Titthålet i Trädgården och på Traktoråkern. Hamnar en hund bakom en sten, en stubbe eller en trädkrona öppnas ett runt hål med mjuk kant i det som skymmer,
 * och hålet följer hunden. Så länge hunden syns är allt helt. I de kapitel som har väggar överallt gör `kontor/snitt.ts` samma sak, men där är hålet alltid öppet.
 */
export interface Skymmare { x: number; z: number; r: number; botten: number; topp: number }
type P3 = { x: number; y: number; z: number };

/** Står stången mellan de två punkterna? Den som är inne i den, som Echo i en ihålig stubbe, skyms också. */
export function skymmer({ x, z, r, botten, topp }: Skymmare, fran: P3, till: P3): boolean {
  const dx = till.x - fran.x, dy = till.y - fran.y, dz = till.z - fran.z, ax = fran.x - x, az = fran.z - z;
  const a = dx * dx + dz * dz, b = ax * dx + az * dz, q = b * b - a * (ax * ax + az * az - r * r);
  if (q <= 0) return false;
  const in_ = Math.max(0, (-b - Math.sqrt(q)) / a), ut = Math.min(1, (-b + Math.sqrt(q)) / a);
  return ut > in_ && Math.min(fran.y + dy * in_, fran.y + dy * ut) < topp && Math.max(fran.y + dy * in_, fran.y + dy * ut) > botten;
}
/** Så högt når maskinernas motorhuv och bakhjul. Med ett lägre tal syntes inte den som hade hoppat av på andra sidan traktorn. */
const MASKINHOG = 2.8;
/** Kronan på träden ute på åkern. */
const LOVET = { r: 2.3, botten: 3.2, topp: 6.8 };
/** Allt i banan som är stort nog att gömma en hund, där det står just nu. Maskiner som någon kör räknas inte, för då sitter hunden på dem, och inte heller en gräsbank, för den går man på. */
export function skymmare(v: Varld): Skymmare[] {
  const ut: Skymmare[] = [], till = (x: number, z: number, r: number, topp: number) => topp > 0.7 && ut.push({ x, z, r, botten: 0, topp });
  for (const b of v.bana.block) if (b.typ === 'hylla' && b.form !== 'stenmur' && b.form !== 'slant') {
    till(b.x, b.z, (b.b + b.d) / 4, b.topp);
    if (b.form === 'bjork' || b.form === 'ronn') ut.push({ x: b.x, z: b.z, ...LOVET });
  } else if (b.typ === 'hal' && b.d < 1 && b.topp < 3) till(b.x, b.z - BO.r, BO.r, 2.6);
  for (const q of v.bana.runda) till(q.x, q.z, q.r, q.h);
  for (const { x, z, t, borta, fall } of v.tunga) {
    // Ärtskidan står rakt upp i änden av bron tills den faller.
    if (!t.bro) borta || till(x, z, t.r, t.h);
    else if (!fall) till(t.bro.x, t.bro.z - t.bro.d / 2, 1.25, 10.5);
  }
  for (const q of v.morotter) if (q.vuxen >= 1) till(q.m.x, q.m.z, q.m.r + 0.2, q.m.topp + 0.6);
  for (const q of v.maskiner) if (!v.hundar.some((h) => h.ombord === q.m.id)) for (const [x, z, r, h] of q.kropp()) till(x, z, r, Math.min(h, MASKINHOG));
  return ut;
}

const HUVUD = `uniform vec4 t0,t1;varying vec3 vV;
float titt(vec4 D,float R){if(D.w<.01||vV.y<D.y-.45||${framfor('D', 'vV')})return 9.;vec3 a=D.xyz-cameraPosition,q=vV-cameraPosition;float t=dot(q,a)/dot(a,a);return t>1.02?9.:length(q-a*t)/(R*D.w*(.5+.5*t));}
float tp2(vec2 a){a=floor(a);return fract(a.x*.5+a.y*a.y*.75);}
`;
// Ett jämnt mönster av små prickar, så att kanten bleknar i stället för att klippas av.
const OPPET = `{vec2 pr=gl_FragCoord.xy;if(min(titt(t0,1.2),titt(t1,1.6))<.72+.36*(tp2(pr*.25)*.0625+tp2(pr*.5)*.25+tp2(pr)))discard;}
`;
const VAR = `
#ifdef USE_INSTANCING
vV=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
#else
vV=(modelMatrix*vec4(position,1.)).xyz;
#endif
`;
/** Hundarnas plats, och i w hur öppet hålet är. */
const [t0, t1] = [0, 1].map(() => ({ value: new THREE.Vector4(0, -99, 0, 0) }));

/** Samma material, fast med hål, till varje material som kan öppnas. Lägg aldrig sådant i `userData`: `clone()` kopierar det som text, och då går kopian sönder. */
export const tvillingar = new WeakMap<THREE.Material, THREE.Material>();
/** Material som är gjorda av ett målat material med något mer på, som snön på fjället. Kopian med hål måste få samma sak på sig. */
export const dessutom = new WeakMap<THREE.Material, (m: THREE.MeshToonMaterial) => void>();
function medHal(m: THREE.Material): THREE.Material | null {
  const forr = tvillingar.get(m);
  if (forr) return forr;
  if (m.transparent) return null;
  const recept = recepten.get(m);
  let ny: THREE.Material;
  if (recept) {
    const { namn, extra, tillagg: { huvud = '', uniformer = {}, horn = ['', ''] } } = recept, q = malatMaterial(namn, extra + OPPET, { huvud: huvud + HUVUD, uniformer: { ...uniformer, t0, t1 }, horn: [horn[0] + 'varying vec3 vV;\n', horn[1] + VAR], nyckel: `${namn}+titthål` });
    q.color = (m as THREE.MeshToonMaterial).color;
    dessutom.get(m)?.(q);
    // Insidan syns i hålet, men skuggan ska vara precis densamma.
    q.side = THREE.DoubleSide;
    q.shadowSide = THREE.BackSide;
    ny = q;
  } else if (m.userData.linje) {
    const k = m as THREE.ShaderMaterial;
    ny = new THREE.ShaderMaterial({
      side: k.side, shadowSide: k.shadowSide, uniforms: { ...k.uniforms, t0, t1 },
      vertexShader: k.vertexShader.replace('void main(){', 'varying vec3 vV;\nvoid main(){' + VAR),
      fragmentShader: BRUS + HUVUD + k.fragmentShader.replace('void main(){', 'void main(){' + OPPET),
    });
  } else return null;
  tvillingar.set(m, ny);
  return ny;
}

export class Sikten {
  private saker: { m: THREE.Mesh; hel: THREE.Material; hal: THREE.Material }[] = [];
  private oppen = false;
  /** Trädkronor och tak, som reglerna inte vet något om. */
  constructor(private v: Varld, private rot: THREE.Object3D, private extra: Skymmare[]) {
    for (const t of [t0, t1]) t.value.set(0, -99, 0, 0);
  }
  /** När allt är byggt: leta upp det som går att öppna. */
  bygg() {
    this.rot.userData.titthal = true;
    this.rot.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || m.userData.hel || (m as unknown as THREE.SkinnedMesh).isSkinnedMesh || Array.isArray(m.material)) return;
      const hel = m.material, hal = medHal(hel);
      if (hal) this.saker.push({ m, hel, hal });
    });
  }
  /** Skyms hunden, sett från kameran? `mycket` är hur många av de tre platserna på hunden som ska vara gömda. */
  skymd(i: number, kam: P3, mycket: number, alla = [...skymmare(this.v), ...this.extra]): boolean {
    const h = this.v.hundar[i], { hojd, radie } = this.v.typer[i].kropp, nara = alla.filter((q) => q.z > h.z - 4 && q.z < h.z + 14);
    return [[-0.7, 0.35], [0.7, 0.35], [0, 0.9]].filter(([a, b]) => { const p = { x: h.x + a * radie, y: h.y + b * hojd, z: h.z }; return nara.some((q) => skymmer(q, p, kam)); }).length >= mycket;
  }
  /** `film`: under en scen är allt helt. */
  rita(dt: number, kam: P3, film: boolean) {
    const alla = [...skymmare(this.v), ...this.extra];
    [t0, t1].forEach(({ value: t }, i) => {
      const h = this.v.hundar[i], bort = !film && !h.bubbla && !h.ombord && this.skymd(i, kam, t.w > 0.01 ? 1 : 3, alla);
      t.set(h.x, h.y + this.v.typer[i].kropp.hojd / 2, h.z, Math.max(0, Math.min(1, t.w + (bort ? dt * 5 : -dt * 4))));
    });
    const oppen = t0.value.w > 0 || t1.value.w > 0;
    if (oppen === this.oppen) return;
    this.oppen = oppen;
    for (const { m, hel, hal } of this.saker) if (m.material === (oppen ? hel : hal)) m.material = oppen ? hal : hel;
  }
}
