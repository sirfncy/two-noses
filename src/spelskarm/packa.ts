import * as THREE from 'three';

type G = THREE.BufferGeometry;
type Lista = THREE.BufferAttribute;

/** Mindre former än så här är inte värda besväret. */
const MINST = 300;
/** Listorna som hör till hörnen. Det som hör till varje exemplar av en form rörs inte. */
const horn = (g: G) => Object.values(g.attributes).filter((a) => !(a instanceof THREE.InstancedBufferAttribute)) as Lista[];

/**
 * De flesta former är byggda av lösa trianglar, och då finns varje hörn fyra gånger. Här blir alla hörn som är precis lika ett enda, och ett index säger vilka som hör till varje triangel.
 * Trianglarna ligger kvar i samma ordning, så bilden blir exakt likadan och `setDrawRange` räknar som förut. Men minnet blir en tredjedel, och grafikkortet slipper räkna ut samma hörn flera gånger.
 * Former som redan delar nästan alla hörn får vara, och de som ändras under spelet: antingen har de ändrats redan i den första bilden, eller så har listan `setUsage(THREE.DynamicDrawUsage)`.
 */
export function packa(rot: THREE.Object3D) {
  const sedda = new Set<G>(), grupper = new Set<G[]>(), hor = new Map<Lista, G[]>();
  rot.traverse((o) => {
    const g = (o as THREE.Mesh).geometry as G | undefined;
    if (!g || sedda.has(g)) return;
    sedda.add(g);
    // En remsa och dess kontur delar listor. De måste slås ihop på samma sätt.
    const listor = horn(g), grupp = listor.map((a) => hor.get(a)).find(Boolean) ?? [];
    grupp.push(g);
    grupper.add(grupp);
    for (const a of listor) hor.set(a, grupp);
  });
  for (const g of grupper) slaIhop(g);
}

let plats = new Int32Array(0);
function slaIhop(grupp: G[]) {
  const listor = [...new Set(grupp.flatMap(horn))], n = listor[0]?.count ?? 0;
  if (n < MINST || grupp.some((g) => g.groups.length || Object.keys(g.morphAttributes).length || (g.index && g.index.count > n * 2))) return;
  if (listor.some((a) => a.count !== n || (a.itemSize * a.array.BYTES_PER_ELEMENT) % 4 || a.array.byteOffset % 4 || a.version || a.usage !== THREE.StaticDrawUsage)) return;
  // Jämför bitarna, inte talen: bara det som är exakt lika slås ihop. Lederna i en figur är korta heltal, två i varje bit.
  const bitar = listor.map((a) => new Uint32Array(a.array.buffer, a.array.byteOffset, a.array.byteLength / 4)), storlek = listor.map((a) => (a.itemSize * a.array.BYTES_PER_ELEMENT) / 4);
  const p = bitar[Math.max(0, listor.indexOf(grupp[0].attributes.position as Lista))], mask = (1 << Math.ceil(Math.log2(n * 1.5))) - 1;
  if (plats.length <= mask) plats = new Int32Array(mask + 1);
  plats.fill(-1, 0, mask + 1);
  const till = new Uint32Array(n), forsta = new Uint32Array(n);
  let antal = 0;
  for (let i = 0; i < n; i++) {
    let h = Math.imul(p[i * 3] ^ Math.imul(p[i * 3 + 1] ^ Math.imul(p[i * 3 + 2], 0x9e3779b1), 0x85ebca6b), 0xc2b2ae35);
    h = (h ^ (h >>> 15)) & mask;
    sok: for (; ; h = (h + 1) & mask) {
      const nr = plats[h];
      if (nr < 0) {
        plats[h] = antal;
        forsta[antal] = i;
        till[i] = antal++;
        break;
      }
      const j = forsta[nr];
      for (let l = 0; l < bitar.length; l++) for (let k = 0, b = bitar[l], s = storlek[l]; k < s; k++) if (b[i * s + k] !== b[j * s + k]) continue sok;
      till[i] = nr;
      break;
    }
  }
  if (antal > n * 0.8) return;
  const nya = new Map(listor.map((a, l) => {
    const s = storlek[l], ut = new Uint32Array(antal * s), fran = bitar[l], Sort = a.array.constructor as Float32ArrayConstructor;
    for (let i = 0; i < antal; i++) for (let k = 0; k < s; k++) ut[i * s + k] = fran[forsta[i] * s + k];
    return [a, new THREE.BufferAttribute(new Sort(ut.buffer), a.itemSize, a.normalized)] as const;
  }));
  // Det sista numret i ett kort index betyder något annat, så dit får det inte räcka.
  const index = new Map<THREE.BufferAttribute | null, THREE.BufferAttribute>(), nytt = (gammalt: THREE.BufferAttribute | null) => {
    const ut = new (antal < 65535 ? Uint16Array : Uint32Array)(gammalt?.count ?? n);
    for (let i = 0; i < ut.length; i++) ut[i] = till[gammalt ? gammalt.getX(i) : i];
    return new THREE.BufferAttribute(ut, 1);
  };
  for (const g of grupp) {
    if (!index.has(g.index)) index.set(g.index, nytt(g.index));
    const i = index.get(g.index)!;
    for (const [namn, a] of Object.entries(g.attributes)) if (nya.has(a as Lista)) g.setAttribute(namn, nya.get(a as Lista)!);
    g.setIndex(i);
  }
}
