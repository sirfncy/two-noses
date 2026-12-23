import * as THREE from 'three';
import type { figur } from './hund';
import { klam, type P3 } from './kameravag';
import { repfarg, R_REP } from './repvy';
import { Slang } from './slang';

/**
 * Repet när det är i en enda röra: några varv runt båda hundarna, precis utanför pälsen. Formen räknas ut ur hundarnas egna kroppar, så att det alltid ligger an.
 * Det kan också ligga i en prydlig ring, och går mjukt från det ena till det andra.
 */
const P = Math.PI, V3 = THREE.Vector3, N = 120;
type Punkt = [x: number, z: number];
type V = [number, number, number];
/** Var en hund är, och hur högt upp på den som repet ligger. */
export interface Plats { x: number; y: number; z: number; vinkel: number; upp?: number }
export interface Varv {
  /** Hur många varv, hur löst det sitter i meter, och hur långt ner det har glidit från 0 till 1. */
  varv: number;
  vidd?: number;
  ner?: number;
  /** Vid vilken vinkel runt hundarna repet börjar. */
  fas?: number;
  /** Så långt från mitten repet får komma på höjden y, när det finns väggar. */
  rum?: (y: number) => number;
}

/** Den minsta runda formen som rymmer alla punkter. */
function omslag(p: Punkt[]): Punkt[] {
  const s = [...p].sort((a, b) => a[0] - b[0] || a[1] - b[1]), kors = (o: Punkt, a: Punkt, b: Punkt) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const halva = (lista: Punkt[]) => { const h: Punkt[] = []; for (const q of lista) { while (h.length > 1 && kors(h.at(-2)!, h.at(-1)!, q) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
  return [...halva(s), ...halva(s.reverse())];
}

/** En hunds midja sedd uppifrån, och hur högt upp repet sitter på den. */
export interface Midja { p: Punkt[]; y: number }
export function midjan(f: ReturnType<typeof figur>): Midja {
  const m = f.kropp.children[0] as THREE.Mesh, q = m.geometry.attributes.position, alla: V[] = [], v = new V3(), runt: Punkt[] = [];
  f.g.updateWorldMatrix(true, true);
  for (let i = 0; i < q.count; i++) alla.push(f.g.worldToLocal(m.localToWorld(v.fromBufferAttribute(q, i))).toArray());
  // Under hakan, så att ansiktet syns.
  const haka = new THREE.Box3();
  f.huvud.traverse((o) => o instanceof THREE.Mesh && o.visible && !o.userData.kontur && haka.expandByObject(o));
  const y = Math.min(Math.max(...alla.filter(([, , z]) => Math.abs(z) < 0.08).map((p) => p[1])) * 0.6, haka.min.y - f.g.position.y - 0.14);
  for (const [px, py, pz] of alla) if (Math.abs(py - y) < 0.12) runt.push([px, pz]);
  return { p: omslag(runt), y };
}

export class Nystan {
  readonly g: THREE.Group;
  private slang = new Slang(N, 7, repfarg, 0.024);
  constructor(private midja: Midja[]) {
    this.g = this.slang.g;
  }
  /** Varven runt hundarna, en punkt för varje ring på slangen. */
  runt(hundar: readonly Plats[], { varv, vidd = 0, ner = 0, fas = 0, rum }: Varv): THREE.Vector3[] {
    const alla: Punkt[] = [];
    hundar.forEach((h, i) => { const c = Math.cos(h.vinkel), s = Math.sin(h.vinkel); for (const [x, z] of this.midja[i].p) alla.push([h.x + x * c + z * s, h.z - x * s + z * c]); });
    const form = omslag(alla), utat = R_REP * 0.8 + vidd, kant: Punkt[] = [];
    // Runt hörnen blir det en båge, så att repet aldrig får en vass vinkel.
    for (let k = 0; k < 96; k++) {
      const a = fas + (k / 96) * 2 * P, ux = Math.sin(a), uz = Math.cos(a);
      let b = form[0], mest = -1e9;
      for (const q of form) { const l = q[0] * ux + q[1] * uz; if (l > mest) (mest = l), (b = q); }
      kant.push([b[0] + ux * utat, b[1] + uz * utat]);
    }
    kant.push(kant[0]);
    const langd = [0];
    for (let k = 1; k < kant.length; k++) langd.push(langd[k - 1] + Math.hypot(kant[k][0] - kant[k - 1][0], kant[k][1] - kant[k - 1][1]));
    const tot = langd.at(-1)!, [a, b] = hundar, ax = b.x - a.x, az = b.z - a.z, l2 = ax * ax + az * az || 1, golv = (h: Plats, i: number) => h.y + (this.midja[i].y * (h.upp ?? 1)) * (1 - ner) + ner * 0.08;
    return Array.from({ length: N }, (_, i) => {
      const f = i / (N - 1), s = f * varv * tot, k = Math.floor(s / tot), rest = s - k * tot;
      let j = 1;
      while (j < kant.length - 1 && langd[j] < rest) j++;
      const q = (rest - langd[j - 1]) / (langd[j] - langd[j - 1] || 1), x = kant[j - 1][0] + (kant[j][0] - kant[j - 1][0]) * q, z = kant[j - 1][1] + (kant[j][1] - kant[j - 1][1]) * q;
      const w = klam(((x - a.x) * ax + (z - a.z) * az) / l2, -0.15, 1.15), y = golv(a, 0) + (golv(b, 1) - golv(a, 0)) * w;
      // Varven ligger ovanpå varandra, lite på sned åt olika håll.
      const vag = Math.sin((s / tot) * 2 * P + k * 2.1) * 0.035 * (1 - ner), stapel = (s / tot - varv / 2) * 0.1 * (1 - ner * 0.5), slut = Math.max(0, 1 - Math.min(f, 1 - f) * 26);
      const ut = new V3(x, y + vag + stapel - slut * slut * 0.12 * (1 - ner), z), l = Math.hypot(x, z), mest = rum?.(ut.y) ?? 1e9;
      return l > mest ? ut.set((x / l) * mest, ut.y, (z / l) * mest) : ut;
    });
  }
  /** En prydlig ring, med `slut` som en lös ände. `plan` är åt vilket håll ringen ligger: 'vagg' hänger på en krok och 'golv' ligger ner. */
  ring(mitt: P3, { r = 0.2, plan = 'vagg' as 'vagg' | 'golv', slut = null as P3 | null, varv = 4.4 } = {}): THREE.Vector3[] {
    const kvar = slut ? Math.round(N * 0.8) : N, ut: THREE.Vector3[] = [];
    for (let i = 0; i < N; i++) {
      const f = Math.min(1, i / (kvar - 1)), v = f * varv * 2 * P + P, rr = r + Math.sin(i * 0.9) * 0.008, d = (f - 0.5) * 0.16;
      const p = plan === 'vagg' ? new V3(mitt[0] + Math.sin(v) * rr, mitt[1] - Math.cos(v) * rr, mitt[2] + d) : new V3(mitt[0] + Math.sin(v) * rr, mitt[1] + d, mitt[2] + Math.cos(v) * rr);
      if (slut && i >= kvar) { const q = (i - kvar + 1) / (N - kvar), s = new V3(...slut); p.lerp(s, q); p.y -= Math.sin(q * P) * 0.05; }
      ut.push(p);
    }
    return ut;
  }
  /** Lägger repet mellan två former. Början av repet kommer först, och slutet sist när `slapar` är över noll. */
  satt(a: THREE.Vector3[], b: THREE.Vector3[] | null = null, f = 0, slapar = 0, bage = 0) {
    if (b && f > 0) a = a.map((p, i) => { const q = klam((f * (1 + slapar) - (i / (N - 1)) * slapar)), u = q * q * (3 - 2 * q), m = p.clone().lerp(b[i], u); m.y += Math.sin(u * P) * bage; return m; });
    this.slang.satt(a, (i) => R_REP * (0.94 + 0.1 * Math.abs(Math.sin(i * 1.7))));
  }
}
