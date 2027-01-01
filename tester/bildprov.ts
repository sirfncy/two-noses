import * as THREE from 'three';
import { expect, it } from 'vitest';
import { INST } from '../src/installningar';
import { HUNDAR } from '../src/karaktarer';
import { Kompis } from '../src/regler/kompis';
import { Varld } from '../src/regler/varld';
import { KAPITEL } from '../src/varldar';
import { visad } from './vyn';

/** Så mycket får kameran ändra farten från en bild till nästa, i meter. */
const RYCK = 0.55;
/** Så långt får en hund flyttas i en enda bild, om den varken var i fart före eller efter. */
const FLYTT = 0.7;
/** I Korallrevet byter kameran plats med flit: bakom en våg när rockan och ubåten bryter ytan, och i springan vid hajen. */
const KLIPP = new Set(['korallrevet']);
/** Åt vilket håll båda hundarna springer vid varje skål, och hur många steg. */
const HALL = { bakat: [0, 1, 80], vanster: [-1, 0, 110], hoger: [1, 0, 200] } as const;
/** Medan hundarna spelar ritas vartannat steg, och medan de springer åt sidorna vart femte. Så många bilder i rad får en hund vara utanför innan kameran har hunnit med. */
const SPELAR = 2, GAR = 5, LANGST = 8;

/**
 * Två datorhundar spelar hela kapitlet, och bilden ställs upp precis som i spelet. Ger allt som rycker till.
 * Vid varje skål springer de först bakåt och åt sidorna, och då ska båda vara kvar i bilden.
 */
async function prova(id: string) {
  const bana = KAPITEL.find((q) => q.id === id)!, v = await Varld.skapa(HUNDAR, bana), bild = await visad(v), styr = [new Kompis(false), new Kompis(true)], fel: string[] = [];
  const plats = [0, 1, 2].map(() => new THREE.Vector3()), fart = [0, 1, 2].map(() => new THREE.Vector3()), langd = [[0, 0], [0, 0]], ny = new THREE.Vector3(), p = new THREE.Vector3();
  let t = 0, skal = -1, lugn = 0, n = 0;
  const rita = (steg: number) => bild.vy.rita(v, v.hundar, 1, (t += steg * INST.steg), steg * INST.steg);
  const var_ = () => `skål ${v.skal}, ${(n / 60).toFixed(1)} s, vid ${v.hundar.map((h) => h.z.toFixed(0)).join(' och ')}`;

  const ga = () => {
    const ute = [0, 0];
    for (const [namn, [x, z, steg]] of Object.entries(HALL)) for (let k = 0; k < steg; k++) {
      v.handelser.length = 0;
      v.steg([0, 1].map(() => ({ x, z, hopp: 0, formaga: 0, hallerFormaga: false })) as never);
      if (k % GAR) continue;
      rita(GAR);
      bild.kam.updateMatrixWorld();
      if (bild.vy.varld!.film || v.klar) break;
      v.hundar.forEach((h, i) => {
        const f = bild.hundar[i].f.g;
        p.copy(f.position).setY(f.position.y + HUNDAR[i].kropp.hojd / 2).project(bild.kam);
        ute[i] = h.bubbla || !f.visible || (Math.abs(p.x) < 1 && Math.abs(p.y) < 1) ? 0 : ute[i] + 1;
        if (ute[i] === LANGST) fel.push(`${var_()}: hund ${i} är utanför bilden när de går ${namn}, ${p.x.toFixed(2)}, ${p.y.toFixed(2)}`);
      });
    }
  };

  for (const i of [0, 1]) (v.auto as boolean[])[i] = true;
  for (; n < 60 * 600 && !v.klar; n++) {
    if (v.skal !== skal) ga(), (skal = v.skal), (lugn = 4);
    v.handelser.length = 0;
    v.steg(styr.map((q, i) => q.las(v, i as 0 | 1)) as never);
    if (n % SPELAR) continue;
    rita(SPELAR);
    const tyst = lugn-- > 0 || bild.vy.varld!.film;
    [bild.kam.position, ...bild.hundar.map((h) => h.f.g.position)].forEach((q, j) => {
      ny.subVectors(q, plats[j]);
      const ryck = ny.distanceTo(fart[j]);
      plats[j].copy(q);
      fart[j].copy(ny);
      if (!j) return void (!tyst && !KLIPP.has(id) && ryck > RYCK && fel.push(`${var_()}: kameran rycker ${ryck.toFixed(2)} m`));
      const [b, a] = langd[j - 1], c = ny.length();
      langd[j - 1] = [c, b];
      if (!tyst && b > FLYTT && b > a * 2 + 0.2 && b > c * 2 + 0.2) fel.push(`${var_()}: hund ${j - 1} flyttas ${b.toFixed(2)} m i en enda bild`);
    });
  }
  if (!v.klar) fel.push(`${var_()}: kom inte fram`);
  return fel;
}

/** Provar några av kapitlen. De ligger i flera filer, så att de kan gå samtidigt. */
export const provaBilden = (...nr: number[]) => it.each(nr.map((k) => KAPITEL[k - 1].id))('%s: inget rycker till, och båda hundarna är kvar i bilden', async (id) => expect(await prova(id)).toEqual([]));
