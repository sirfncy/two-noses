import * as THREE from 'three';

/**
 * Knappar och pilar ritas framför allt annat, så hamnar de på en hund syns inte hunden. Kapitlen säger var de ska sitta i världen, men var det blir i bilden beror på kameran:
 * i ett lågt och brett fönster, som på en telefon, står hundarna nästan mitt bakom märket. Därför flyttas de här, på ett ställe, när kameran och hundarna står rätt för bilden.
 * Märket glider rakt upp eller ut åt sidan tills det ligger precis utanför hunden, och tillbaka när hunden har gått.
 * Ett märke som bara delvis syns vid bildens kant glider in, så att det aldrig är avskuret.
 */
export interface Marke {
  readonly g: THREE.Group;
  /** Radien i gruppens egna mått. */
  readonly r: number;
  /** Bara uppåt: en pil som pekar ner på en plats måste ligga rakt ovanför den. */
  readonly rakt: boolean;
  /** Hur långt märket har flyttats just nu, åt höger och uppåt i bilden, i meter. */
  readonly undan: THREE.Vector2;
}
const nu = new Set<Marke>();
/** Säger till att märket syns i den här bilden. */
export const synsNu = (m: Marke) => void nu.add(m);
/** Var märkena hamnade i den senaste bilden: åt sidan, uppåt och radien, delat med avståndet. */
export const marken: [x: number, y: number, r: number][] = [];

const R = new THREE.Vector3(), U = new THREE.Vector3(), F = new THREE.Vector3(), p = new THREE.Vector3(), vag = new THREE.Vector3(), skala = new THREE.Vector3(), M3 = new THREE.Matrix3(), oga = new THREE.Vector3();
/** Luften mellan hunden och märket, i meter, och hur stor del av höjden som hunden är bred. */
const LUFT = 0.06, BRED = 0.56;
/** Flyttar in det som sticker ut en bit utanför kanten. Det som ligger helt utanför får vara kvar där. */
const innanfor = (q: number, r: number, fran: number, till: number) => (q > till - r * 1.05 && q < till + r ? till - r * 1.05 : q < fran + r * 1.05 && q > fran - r ? fran + r * 1.05 : q);

/** Flyttar märkena som syns. `hundar` är grupperna som ritas och hur höga hundarna är. */
export function gaUndan(kam: THREE.PerspectiveCamera, hundar: { g: THREE.Object3D; hojd: number }[], dt: number) {
  marken.length = 0;
  if (!nu.size) return;
  kam.updateWorldMatrix(true, false);
  kam.matrixWorld.extractBasis(R, U, F);
  oga.setFromMatrixPosition(kam.matrixWorld);
  F.negate();
  const iBild = (q: THREE.Vector3) => { q.sub(oga); const d = q.dot(F); return { x: q.dot(R) / d, y: q.dot(U) / d, d }; };
  const e = kam.projectionMatrix.elements, tak = (1 + e[9]) / e[5], botten = (e[9] - 1) / e[5], hoger = (1 + e[8]) / e[0], vanster = (e[8] - 1) / e[0];
  const cirklar = hundar.filter(({ g }) => g.visible).map(({ g, hojd }) => {
    const s = g.getWorldScale(skala).y * hojd, q = iBild(g.getWorldPosition(p).addScaledVector(U, s * 0.52));
    return { ...q, r: (s * BRED + LUFT) / q.d };
  }).filter((c) => c.d > 0.5);
  for (const m of nu) {
    m.g.updateWorldMatrix(true, true);
    const barn = m.g.children[0], storlek = m.g.getWorldScale(skala).x, q = iBild(barn.getWorldPosition(p)), r = (m.r * storlek) / q.d;
    const x0 = q.d > 0.5 ? innanfor(q.x, r, vanster, hoger) : q.x, y0 = q.d > 0.5 ? innanfor(q.y, r, botten, tak) : q.y;
    let x = x0, y = y0;
    if (q.d > 0.5) for (let varv = 0; varv < 4; varv++) for (const c of cirklar) {
      const ihop = c.r + r;
      if (Math.hypot(x - c.x, y - c.y) >= ihop) continue;
      // Riktningen räknas från hundens tassar och inte från mitten. Då går märket nästan alltid uppåt, och det byter aldrig håll tvärt när hunden springer förbi under det.
      let dx = m.rakt ? 0 : x - c.x, dy = m.rakt ? 1 : Math.max(0.15 * c.r, y - (c.y - c.r * 0.9));
      const l = Math.hypot(dx, dy);
      dx /= l, dy /= l;
      const a = dx * (x - c.x) + dy * (y - c.y), b = (x - c.x) ** 2 + (y - c.y) ** 2 - ihop * ihop, s = -a + Math.sqrt(a * a - b);
      x += dx * s;
      y += dy * s;
      // Ovanför bildens kant syns det inte. Då får det gå ut åt sidan i stället.
      const hogst = Math.max(tak - r * 1.05, y0);
      if (y > hogst) (y = hogst), (x = c.x + (x < c.x ? -1 : 1) * Math.sqrt(Math.max(0, ihop * ihop - (y - c.y) ** 2)));
    }
    // Den närmare bilden på telefonen ska se var märket hör hemma, så att den vidgas när det behövs.
    if (q.d > 0.5) marken.push([x - x0 + q.x, y - y0 + q.y, r]);
    // Ett märke som just kommer fram börjar på rätt plats. Sedan glider det.
    const k = m.g.scale.x < 0.2 ? 1 : 1 - Math.exp(-dt * 14);
    m.undan.x += ((x - q.x) * q.d - m.undan.x) * k;
    m.undan.y += ((y - q.y) * q.d - m.undan.y) * k;
    vag.copy(R).multiplyScalar(m.undan.x).addScaledVector(U, m.undan.y).applyMatrix3(M3.setFromMatrix4(m.g.matrixWorld).invert());
    barn.position.add(vag);
  }
  nu.clear();
}
