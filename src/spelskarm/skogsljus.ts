import * as THREE from 'three';
import { BRUS, dimma, ihop, kontur, konturform, malatMaterial, tiden } from './former';
import type { Varldsvy } from './varldsvy';

/**
 * Ljuset i bokskogen. Natten är blå, och allt som lyser gör det av sig självt: det är målat med full färg även i mörkret, har ett sken på marken runt sig och en mjuk gloria.
 * `glod` i ett hörn säger hur mycket just den delen kan lysa, och `vaken` hur mycket saken lyser nu.
 */
type G = THREE.BufferGeometry;
const P = Math.PI;
export const LJUS = { svamp: '#4ff0dc', prick: '#d4fff8', fot: '#fff2df', kada: '#ffb52e', eld: '#ffe58a', lykta: '#ffab45' } as const;

/** Hur mycket varje del lyser när den är vaken: 0 är målad som allt annat, 1 har full färg i mörkret. */
export function lys(g: G, hur: number | ((x: number, y: number, z: number) => number)): G {
  const p = g.attributes.position;
  return g.setAttribute('glod', new THREE.BufferAttribute(Float32Array.from({ length: p.count }, (_, i) => (typeof hur === 'number' ? hur : hur(p.getX(i), p.getY(i), p.getZ(i)))), 1));
}
/** Slår ihop delar där bara några lyser. */
export const ihopLys = (del: G[]) => ihop(del.map((g) => (g.attributes.glod ? g : lys(g, 0))));
/** En ensam sak har samma värde i alla hörn. */
export function vaken(g: G, v: number): G {
  const a = g.attributes.vaken as THREE.BufferAttribute | undefined;
  if (!a) return g.setAttribute('vaken', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(v), 1));
  if (a.array[0] !== v) (a.array as Float32Array).fill(v), (a.needsUpdate = true);
  return g;
}

/** Samma målade yta som allt annat, men den kan också lysa. `horn` kan ändra formen, som i `former.ts`. */
export function lysmaterial(namn: string, horn: [string, string] = ['', ''], extra = '', huvud = '') {
  // Det som sover är grått och matt, och får sin färg när det vaknar.
  const m = malatMaterial(namn, `diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.34,.46,.55)+vec3(.012,.03,.045),vSover);${extra}`, { huvud: `varying float vGlod,vSover;\n${huvud}`, horn: [`attribute float glod,vaken;varying float vGlod,vSover;\n${horn[0]}`, `vGlod=glod*vaken;vSover=step(.01,glod)*(1.-clamp(vaken,0.,1.));${horn[1]}`] }), bas = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    bas.call(m, s, r);
    // Det som ritas många på en gång har sin plats i en egen matris. Utan den vet mörkret inte var de står.
    s.vertexShader = s.vertexShader.replace('vRum=(modelMatrix*vec4(position,1.)).xz;', '#ifdef USE_INSTANCING\nvRum=(modelMatrix*instanceMatrix*vec4(position,1.)).xz;\n#else\nvRum=(modelMatrix*vec4(position,1.)).xz;\n#endif');
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `float gl=clamp(vGlod,0.,2.),kantljus=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.);
outgoingLight=mix(outgoingLight,diffuseColor.rgb*(1.04+.1*akv)+(diffuseColor.rgb*.35+vec3(.05))*kantljus,min(1.,gl))+diffuseColor.rgb*max(0.,gl-1.)*.4;
#include <opaque_fragment>`);
  };
  return m;
}
export const lysmalat = lysmaterial('lysmalat');

/** Ett ljus i skogen: var det är, hur stort skenet på marken och glorian är, och hur starkt det lyser just nu. */
export interface Kalla {
  x: number;
  y: number;
  z: number;
  /** Höjden där skenet faller. Utan det syns bara glorian. */
  golv?: number;
  /** Skenets radie på marken och glorians i luften. */
  r: number;
  gloria: number;
  /** Glorian ligger bakom saken och inte framför, så att den aldrig täcker den som står där. */
  bak?: boolean;
  /** Marken under glorian, om skenet inte faller där. Glorian tonar ut mot den, så att det inte blir någon kant där de möts. */
  mark?: number;
  farg: THREE.Color;
  styrka: number;
  /** Lyser också upp hundarna och stammarna. Bara de starkaste i närheten får en egen lampa. */
  lampa?: number;
  /** Tänds på egen hand och väntar inte på `ljusfront`. */
  fri?: boolean;
}
const RYMS = 380, LAMPOR = 2;

/** I scenen före kapitlet tänds skogen efter hand: allt som ligger bortom `z` är släckt, och `skumt` är hur mörk natten är. I spelet lyser allt. */
export const ljusfront = { z: -1e9, skumt: 0 };
export const tant = (z: number) => Math.max(0, Math.min(1, (z - ljusfront.z) / 1.6));
/** I de mörka partierna sover allt som växer tills skallet når dit. `skogsmorkret.ts` svarar. */
export const natten = { vaken: (_x: number, _z: number) => 1 };
export const vaket = (x: number, z: number) => tant(z) * natten.vaken(x, z);
/** Skenet i varje värld, för den som vill lägga till ett ljus efteråt. */
export const skenet = new WeakMap<object, Sken>();

/** Alla sken och glorior i skogen, i två ritanrop, och de få riktiga lamporna. */
export class Sken {
  private alla: Kalla[] = [];
  private golv: THREE.InstancedMesh;
  private luft: THREE.Mesh;
  private tonG = new THREE.InstancedBufferAttribute(new Float32Array(RYMS * 3), 3);
  private tonL = new THREE.InstancedBufferAttribute(new Float32Array(RYMS * 3), 3);
  private plats = new THREE.InstancedBufferAttribute(new Float32Array(RYMS * 4), 4);
  private marken = new THREE.InstancedBufferAttribute(new Float32Array(RYMS), 1);
  /** Hundarnas mitt och storlek. Glorian är tunn där en hund är, så att den alltid syns. */
  private hund = { value: [new THREE.Vector4(), new THREE.Vector4()] };
  private lampor = Array.from({ length: LAMPOR }, () => ({ l: new THREE.PointLight('#fff', 0, 11, 1.6), k: null as Kalla | null, f: 0 }));

  constructor(vy: Varldsvy) {
    const u = { tid: tiden, dn: dimma.nara, dl: dimma.langt }, plan = new THREE.PlaneGeometry(2, 2).rotateX(-P / 2).setAttribute('ton', this.tonG);
    this.golv = new THREE.InstancedMesh(plan, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: u, polygonOffset: true, polygonOffsetFactor: -1,
      vertexShader: 'attribute vec3 ton;varying vec2 vP;varying vec3 vT,vW;varying float vD;void main(){vP=position.xz;vT=ton;vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vW=w.xyz;vec4 mv=viewMatrix*w;vD=-mv.z;gl_Position=projectionMatrix*mv;}',
      // Målat i tre lager med ojämn kant, som våt akvarell.
      fragmentShader: `${BRUS}uniform float tid,dn,dl;varying vec2 vP;varying vec3 vT,vW;varying float vD;
void main(){float b=n3(vec3(vW.x*1.4,tid*.12,vW.z*1.4))-.5,r=length(vP)+b*.24;if(r>1.)discard;
float a=.62*pow(1.-r,1.7)+.13*(1.-smoothstep(.6,.68,r))+.12*(1.-smoothstep(.3,.37,r));
gl_FragColor=vec4(vT*a*(1.-smoothstep(dn,dl,vD)),1.);
#include <colorspace_fragment>
}`,
    }), RYMS);
    const ruta = new THREE.InstancedBufferGeometry();
    ruta.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)).setAttribute('plats', this.plats).setAttribute('ton', this.tonL).setAttribute('marken', this.marken).setIndex([0, 1, 2, 0, 2, 3]);
    this.luft = new THREE.Mesh(ruta, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...u, hund: this.hund },
      vertexShader: 'attribute vec4 plats;attribute vec3 ton;attribute float marken;varying vec2 vP;varying vec3 vT,vV;varying float vD,vH;void main(){vP=position.xy;vT=ton;vec4 mv=viewMatrix*modelMatrix*vec4(plats.xyz,1.);vD=-mv.z;float w=abs(plats.w);mv.xyz*=1.+(plats.w<0.?.6:-min(.5,w*.45))/length(mv.xyz);mv.xy+=position.xy*w;vV=mv.xyz;vH=((transpose(mat3(viewMatrix))*mv.xyz).y+cameraPosition.y-marken)/w;gl_Position=projectionMatrix*mv;}',
      fragmentShader: `uniform float dn,dl;uniform vec4 hund[2];varying vec2 vP;varying vec3 vT,vV;varying float vD,vH;
float fram(vec4 h){return 1.-.82*(1.-smoothstep(.45,1.15,length(cross(normalize(vV),(viewMatrix*vec4(h.xyz,1.)).xyz))/h.w));}
void main(){float r=length(vP);if(r>1.)discard;float a=(pow(1.-r,2.2)+.35*pow(1.-r,7.))*fram(hund[0])*fram(hund[1])*smoothstep(0.,.55,vH);gl_FragColor=vec4(vT*a*(1.-.8*smoothstep(dn,dl,vD)),1.);
#include <colorspace_fragment>
}`,
    }));
    this.golv.frustumCulled = this.luft.frustumCulled = false;
    this.golv.renderOrder = 1;
    this.luft.renderOrder = 4;
    vy.rot.add(this.golv, this.luft, ...this.lampor.map((q) => q.l));
    skenet.set(vy, this);
    // Sist i varje bild, när alla har sagt hur starkt de lyser.
    queueMicrotask(() => vy.uppdatera.push((_, dt) => this.rita(vy, dt)));
  }

  ny(k: Omit<Kalla, 'farg' | 'styrka'> & { farg: string; styrka?: number }): Kalla {
    const q = { styrka: 0, ...k, farg: new THREE.Color(k.farg) };
    this.alla.push(q);
    return q;
  }
  bort(kallor: Kalla[]) {
    this.alla = this.alla.filter((k) => !kallor.includes(k));
  }

  private rita(vy: Varldsvy, dt: number) {
    const m = new THREE.Matrix4(), [a, b] = vy.hundpa, x = (a.x + b.x) / 2, z = (a.z + b.z) / 2, nara = 24, borta = 58;
    vy.hundpa.forEach((h, i) => { const { hojd } = vy.v.typer[i].kropp; this.hund.value[i].set(h.x, h.y + hojd * 0.52, h.z, hojd * 0.72); });
    let g = 0, l = 0;
    const basta: [number, Kalla][] = [];
    for (const k of this.alla) {
      const s = k.styrka * (k.fri ? 1 : tant(k.z));
      if (s < 0.01 || k.z > z + nara || k.z < z - borta) continue;
      const { r: fr, g: fg, b: fb } = k.farg;
      if (k.golv !== undefined && k.r && g < RYMS) this.golv.setMatrixAt(g, m.makeScale(k.r, 1, k.r).setPosition(k.x, k.golv + 0.035, k.z)), this.tonG.setXYZ(g++, fr * s, fg * s, fb * s);
      if (k.gloria && l < RYMS) this.plats.setXYZW(l, k.x, k.y, k.z, k.bak ? -k.gloria : k.gloria), this.marken.setX(l, k.bak ? (k.mark ?? k.golv ?? -99) : -99), this.tonL.setXYZ(l++, fr * s * 0.55, fg * s * 0.55, fb * s * 0.55);
      if (k.lampa) basta.push([(k.lampa * s) / (1 + ((k.x - x) ** 2 + (k.z - z) ** 2) / 50), k]);
    }
    this.golv.count = g;
    (this.luft.geometry as THREE.InstancedBufferGeometry).instanceCount = l;
    this.golv.visible = g > 0;
    this.luft.visible = l > 0;
    this.golv.instanceMatrix.needsUpdate = this.tonG.needsUpdate = this.tonL.needsUpdate = this.plats.needsUpdate = this.marken.needsUpdate = true;
    basta.sort((p, q) => q[0] - p[0]);
    const vill = basta.slice(0, LAMPOR).map(([, k]) => k);
    for (const q of this.lampor) {
      // En lampa tonar ner innan den flyttar till nästa ljus, så att inget hoppar.
      const kvar = !!q.k && vill.includes(q.k);
      q.f = Math.max(0, Math.min(1, q.f + (kvar ? dt : -dt) / 0.3));
      if (!kvar && q.f <= 0) q.k = vill.find((k) => !this.lampor.some((o) => o.k === k)) ?? null;
      q.l.intensity = q.k ? q.f * q.k.styrka * (q.k.lampa ?? 0) : 0;
      if (q.k) q.l.position.set(q.k.x, q.k.y + 0.7, q.k.z + 0.3), q.l.color.copy(q.k.farg);
    }
  }
}

/** En kontur som är lika tjock i bilden hur nära saken än är, till det som är stort och ses både på nära och långt håll. */
export function jamnkontur(tjock: number) {
  const k = kontur(0.05);
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, uniforms: { ...k.uniforms, tjock: { value: tjock } }, fragmentShader: k.fragmentShader,
    vertexShader: `${BRUS}uniform float tjock;attribute vec3 kontur;varying float vD;
void main(){vec4 p=vec4(position,1.);vec3 n=kontur;
#ifdef USE_INSTANCING
p=instanceMatrix*p;n=normalize(mat3(instanceMatrix)*n);
#endif
p.xyz+=n*length((modelViewMatrix*p).xyz)*tjock*(.6+.8*n3(position*4.));
vec4 mv=modelViewMatrix*p;vD=-mv.z;gl_Position=projectionMatrix*mv;}`,
  });
}

/** Säger om något av det som ritas ligger i bilden. */
type Klotprov = (x: number, y: number, z: number, r: number) => boolean;
const provas = new WeakMap<Varldsvy, { g: THREE.Object3D; skugga: boolean; nagon: (syns: Klotprov) => boolean; delar?: THREE.Object3D[] }[]>();
/** Det som är hopslaget eller ligger utspritt ritas annars alltid, även när inget av det är i bilden. `nagon` frågar för varje del tills en syns. */
export const ritaBaraISikte = (vy: Varldsvy, g: THREE.Object3D, skugga: boolean, nagon: (syns: Klotprov) => boolean) => void (provas.get(vy) ?? provas.set(vy, []).get(vy)!).push({ g, skugga, nagon });
const kon = new THREE.Frustum(), konen = new THREE.Matrix4(), klot = new THREE.Sphere();
/** Görs sist i varje bild, när kameran står där den ska. Lagret används i stället för `visible`, som reglerna för varje sak redan sköter. Det gäller skuggan också. */
export function slackUtanfor(vy: Varldsvy, kam: THREE.Camera) {
  kam.updateMatrixWorld();
  kon.setFromProjectionMatrix(konen.multiplyMatrices(kam.projectionMatrix, kam.matrixWorldInverse));
  for (const q of provas.get(vy) ?? []) {
    if (!q.g.visible) continue;
    if (!q.delar) (q.delar = []), q.g.traverse((o) => q.delar!.push(o));
    // De flesta grupper står i världens mitt, men svamparna i pälsen följer med hunden.
    const vaxt = q.g.matrix.getMaxScaleOnAxis();
    // Något högt som står strax utanför kan ändå kasta sin skugga in i bilden. Solen står snett bakom kameran.
    const syns = q.g.parent !== vy.rot || q.nagon((x, y, z, r) => { klot.center.set(x, y, z).applyMatrix4(q.g.matrix); klot.radius = r * vaxt + 0.2 + (q.skugga ? 0.3 + Math.max(0, y) * 0.7 : 0); return kon.intersectsSphere(klot); });
    for (const o of q.delar) o.layers.mask = +syns;
  }
}

/** Var en av många likadana saker står, hur stor den är och hur mycket den lyser. */
export interface Plats { x: number; y: number; z: number; s: number; vrid?: number; hojd?: number; /** Lutningen framåt och åt sidan. */ luta?: number; rull?: number; /** Den egna tonen, om de inte är likadana. */ farg?: THREE.Color; /** Vridningen, när den är friare än så. */ q?: THREE.Quaternion; vaken: number }
/** Många likadana saker som lyser var för sig. Bara de som är i närheten ritas, i ett ritanrop och ett till för konturen. */
export class Klunga {
  readonly g = new THREE.Group();
  private m: THREE.InstancedMesh;
  private vak: THREE.InstancedBufferAttribute;
  private skugga: boolean;
  constructor(vy: Varldsvy, form: G, readonly alla: Plats[], kant = 0.035, { skugga = false, material = lysmalat as THREE.Material, linje = undefined as THREE.Material | undefined, egna = [] as string[] } = {}) {
    this.vak = new THREE.InstancedBufferAttribute(new Float32Array(alla.length), 1);
    konturform(form).setAttribute('vaken', this.vak);
    for (const namn of egna) form.setAttribute(namn, new THREE.InstancedBufferAttribute(new Float32Array(alla.length), 1));
    this.m = new THREE.InstancedMesh(form, material, alla.length);
    this.m.castShadow = this.skugga = skugga;
    this.m.receiveShadow = true;
    this.m.frustumCulled = false;
    // Färgerna ska finnas från början. Kommer de först när något syns måste grafikkortet göra om materialet mitt i spelet.
    if (alla.some((q) => q.farg)) this.m.setColorAt(0, new THREE.Color());
    this.g.add(this.m);
    if (kant || linje) {
      const k = new THREE.InstancedMesh(form, linje ?? kontur(kant), alla.length);
      k.instanceMatrix = this.m.instanceMatrix;
      k.frustumCulled = false;
      this.g.add(k);
    }
    // Ingen har fått sin plats än. Utan det här ritas alla mitt i kapitlets början tills hundarna kommer i närheten.
    for (const o of this.g.children) (o as THREE.InstancedMesh).count = 0;
    vy.rot.add(this.g);
    form.computeBoundingSphere();
    const { center, radius } = form.boundingSphere!, R = center.length() + radius, m = this.m.instanceMatrix.array;
    ritaBaraISikte(vy, this.g, skugga, (syns) => {
      for (let n = 0; n < this.m.count * 16; n += 16) if (syns(m[n + 12], m[n + 13], m[n + 14], R * Math.max(Math.hypot(m[n], m[n + 1], m[n + 2]), Math.hypot(m[n + 4], m[n + 5], m[n + 6])))) return true;
      return false;
    });
  }
  /** `egna` är fler värden för varje sak, till det egna skuggspråket. */
  /** Det som är längst fram är litet och växer när man kommer närmare, så att inget dyker upp när man ser långt. Med kameran, som då ska stå rätt, ritas bara det som syns. Det går bara för sådant som inte kastar skugga. bara väljer ut några av dem. */
  rita(z: number, egna: Record<string, (i: number) => number> = {}, fram = 62, bak = 20, kam?: THREE.Camera, bara?: (q: Plats) => boolean) {
    const d = new THREE.Object3D(), a = this.m.geometry.attributes, syns = kam && new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(kam.projectionMatrix, kam.matrixWorldInverse.copy(kam.matrixWorld).invert())), runt = new THREE.Sphere();
    let n = 0, narmast = -Infinity;
    this.alla.forEach((q, i) => {
      const s = q.s * Math.min(1, (q.z - z + fram) / 12);
      if (q.z > z + bak || s < 0.01 || (bara && !bara(q))) return;
      if (syns && !syns.intersectsSphere(runt.set(d.position.set(q.x, q.y, q.z), s * 1.2))) return;
      d.position.set(q.x, q.y, q.z);
      if (q.q) d.quaternion.copy(q.q);
      else d.rotation.set(q.luta ?? 0, q.vrid ?? 0, q.rull ?? 0);
      d.scale.set(s, s * (q.hojd ?? 1), s);
      d.updateMatrix();
      this.m.setMatrixAt(n, d.matrix);
      if (q.farg) this.m.setColorAt(n, q.farg);
      for (const namn in egna) (a[namn] as THREE.InstancedBufferAttribute).setX(n, egna[namn](i));
      this.vak.setX(n++, q.vaken);
      narmast = Math.max(narmast, q.z);
    });
    for (const o of this.g.children) (o as THREE.InstancedMesh).count = n;
    this.g.visible = n > 0;
    // Långt bort i diset är både konturen och skuggan för små för att synas, och då ritas de inte alls.
    const nara = narmast > z - 40;
    if (this.g.children[1]) this.g.children[1].visible = nara;
    this.m.castShadow = this.skugga && nara;
    this.m.instanceMatrix.needsUpdate = this.vak.needsUpdate = true;
    if (this.m.instanceColor) this.m.instanceColor.needsUpdate = true;
    for (const namn in egna) (a[namn] as THREE.InstancedBufferAttribute).needsUpdate = true;
  }
}
