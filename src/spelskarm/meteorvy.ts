import * as THREE from 'three';
import { BLACK, BRUS, dimma, glsl, malatMaterial, tiden } from './former';
import { klam, manssten, mjuk, type P3 } from './rymdform';

/**
 * Stenarna från himlen: runda och glödande, med en svans av ljus.
 * På marken syns alltid i god tid var de slår ner: en mörk skugga som växer, och en ljus ring som drar ihop sig tills den är lika stor som stenen.
 */
const { max } = Math;

/** Konturen är lika tjock hur stor stenen än är. */
const stenkontur = (tjock: number) => new THREE.ShaderMaterial({
  side: THREE.BackSide, uniforms: { df: dimma.farg, dn: dimma.nara, dl: dimma.langt },
  vertexShader: `${BRUS}attribute vec3 kontur;varying float vD;void main(){vec4 p=instanceMatrix*vec4(position,1.);p.xyz+=normalize(mat3(instanceMatrix)*kontur)*${tjock.toFixed(3)}*(.45+1.1*n3(position*4.));vec4 mv=modelViewMatrix*p;vD=-mv.z;gl_Position=projectionMatrix*mv;}`,
  fragmentShader: `uniform vec3 df;uniform float dn,dl;varying float vD;void main(){gl_FragColor=vec4(mix(${glsl(BLACK)},df,smoothstep(dn,dl,vD)*.7),1.);
#include <colorspace_fragment>
}`,
});

/** Alla stenar, svansar och märken i fyra ritanrop. I varje bild: lägg dit dem som syns, och sist `klart`. */
export class Meteorer {
  readonly g = new THREE.Group();
  private sten: THREE.InstancedMesh;
  private linje: THREE.InstancedMesh;
  private svans: THREE.InstancedMesh;
  private mark: THREE.InstancedMesh;
  private het: THREE.InstancedBufferAttribute;
  private glans: THREE.InstancedBufferAttribute;
  private fas: THREE.InstancedBufferAttribute;
  private ns = 0;
  private nv = 0;
  private nm = 0;
  private o = new THREE.Object3D();
  private d = new THREE.Vector3();
  constructor(private antal: number) {
    const form = manssten(1, 71, { grovt: 0.1 });
    this.het = new THREE.InstancedBufferAttribute(new Float32Array(antal), 1);
    form.setAttribute('het', this.het);
    // Skorpan är mörk och sprucken. Ju hetare den är, desto mer glöder det i sprickorna.
    const material = malatMaterial('glodsten', `float sp=abs(n3(vQ*2.1+3.)-.5)+abs(n3(vQ*4.3)-.5)*.35,spricka=1.-smoothstep(.05,.17,sp),glor=clamp(spricka*vHet*1.5+smoothstep(.45,1.,vHet)*(.35+.5*n3(vQ*3.1+tid*.9)),0.,1.);
vec3 glod=mix(${glsl('#d8431a')},${glsl('#ffb03a')},smoothstep(.3,.85,glor));glod=mix(glod,${glsl('#fff0b0')},smoothstep(.86,1.,glor));
diffuseColor.rgb=mix(diffuseColor.rgb*mix(vec3(1.),vec3(.52,.4,.44),min(1.,vHet*1.6)),glod,glor);totalEmissiveRadiance+=glod*glor*(.55+.35*vHet);`, { huvud: 'varying float vHet;\n', horn: ['attribute float het;varying float vHet;\n', 'vHet=het;'] });
    // De lyser själva, så diset i rymden släcker dem inte.
    material.fog = false;
    this.sten = new THREE.InstancedMesh(form, material, antal);
    this.linje = new THREE.InstancedMesh(form, stenkontur(0.055), antal);
    this.linje.instanceMatrix = this.sten.instanceMatrix;
    this.sten.castShadow = true;
    // Svansen: en lång droppe av eld, tätast vid stenen. z går från stenen och bakåt.
    const eld = new THREE.CylinderGeometry(0.03, 1.12, 1, 20, 12, true).translate(0, 0.5, 0).rotateX(PI2);
    this.glans = new THREE.InstancedBufferAttribute(new Float32Array(antal), 1);
    eld.setAttribute('glans', this.glans);
    this.svans = new THREE.InstancedMesh(eld, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { tid: tiden },
      vertexShader: `${BRUS}uniform float tid;attribute float glans;varying float vF,vG;varying vec3 vN,vV,vP;void main(){vG=glans;vF=position.z;vec3 p=position;p.xy*=1.+(n3(vec3(position.xy*1.7,position.z*7.-tid*9.))-.4)*.75*smoothstep(.02,.4,position.z);vP=p;vec4 mv=modelViewMatrix*instanceMatrix*vec4(p,1.);vN=normalize(mat3(modelViewMatrix)*mat3(instanceMatrix)*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}`,
      fragmentShader: `${BRUS}uniform float tid;varying float vF,vG;varying vec3 vN,vV,vP;void main(){float k=abs(dot(normalize(vN),normalize(vV))),n=n3(vec3(vP.xy*2.4,vF*9.-tid*11.));vec3 f=mix(${glsl('#fff2c4')},${glsl('#ffab3d')},smoothstep(.0,.22,vF));f=mix(f,${glsl('#ef5a2a')},smoothstep(.16,.62,vF));f=mix(f,${glsl('#7a3f9e')},smoothstep(.55,1.,vF));
float a=vG*smoothstep(.0,.62,k)*(1.-smoothstep(.25,1.,vF+(n-.5)*.3))*(.55+.5*n);if(a<.004)discard;gl_FragColor=vec4(f,a);
#include <colorspace_fragment>
}`,
    }), antal);
    this.svans.renderOrder = 4;
    // Märket på marken.
    const platta = new THREE.PlaneGeometry(2, 2).rotateX(-PI2);
    this.fas = new THREE.InstancedBufferAttribute(new Float32Array(antal * 2), 2);
    platta.setAttribute('fas', this.fas);
    this.mark = new THREE.InstancedMesh(platta, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -10, uniforms: { tid: tiden, dn: dimma.nara, dl: dimma.langt },
      vertexShader: 'attribute vec2 fas;varying vec2 vP,vF;varying float vD;void main(){vP=position.xz*2.7;vF=fas;vec4 mv=modelViewMatrix*instanceMatrix*vec4(position,1.);vD=-mv.z;gl_Position=projectionMatrix*mv;}',
      // Ett i vP är stenens radie. Skuggan växer och blir tätare, och ringen landar precis runt den.
      fragmentShader: `${BRUS}uniform float tid,dn,dl;varying vec2 vP,vF;varying float vD;void main(){float r=length(vP),f=vF.x,bort=1.-smoothstep(dn,dl,vD),ojamn=(n3(vec3(vP*2.2,1.))-.5)*.12;
float skugga=(1.-smoothstep(.45+.45*f,.72+.42*f,r+ojamn))*(.3+.45*f);
float R=mix(2.45,1.08,1.-pow(1.-f,1.7)),b=mix(.055,.11,f),ring=1.-smoothstep(b*.55,b,abs(r-R+ojamn*.3)),glans=exp(-pow((r-R)/.26,2.))*.4;
vec3 kant=mix(${glsl('#ffe9a8')},${glsl('#ff8a3a')},smoothstep(.55,1.,f));
float ljus=max(ring,glans)*smoothstep(0.,.12,f)*vF.y;
vec4 ut=vec4(${glsl('#1d1836')},skugga*vF.y);ut.rgb=mix(ut.rgb,kant,ljus/max(.001,ljus+ut.a*(1.-ljus)));ut.a=ljus+ut.a*(1.-ljus);
if(ut.a<.004)discard;gl_FragColor=vec4(ut.rgb,ut.a*bort);
#include <colorspace_fragment>
}`,
    }), antal);
    this.mark.renderOrder = 1;
    for (const m of [this.sten, this.linje, this.svans, this.mark]) (m.frustumCulled = false), (m.count = 0), this.g.add(m);
  }
  /** En sten med radien r. `het` är hur mycket den glöder. Far den genom rymden är `bak` riktningen som svansen pekar åt, och `lang` hur lång den är. */
  lagg(p: Readonly<P3>, r: number, het: number, vrid: number, bak: Readonly<P3> | null = null, lang = 0, glans = 1) {
    const { o } = this;
    if (this.ns >= this.antal) return;
    o.position.set(...(p as P3));
    o.rotation.set(vrid * 0.7, vrid, vrid * 0.4);
    o.scale.setScalar(r);
    o.updateMatrix();
    this.sten.setMatrixAt(this.ns, o.matrix);
    this.het.setX(this.ns++, het);
    if (!bak || lang <= 0) return;
    o.quaternion.setFromUnitVectors(FRAM, this.d.set(...(bak as P3)).normalize());
    o.scale.set(r, r, lang);
    o.updateMatrix();
    this.svans.setMatrixAt(this.nv, o.matrix);
    this.glans.setX(this.nv++, glans);
  }
  /** Märket där en sten med radien r ska slå ner. f går från 0 till 1, när den är framme. */
  marke(x: number, y: number, z: number, r: number, f: number, syns = 1) {
    if (this.nm >= this.antal) return;
    this.o.position.set(x, y, z);
    this.o.rotation.set(0, 0, 0);
    this.o.scale.setScalar(r * 2.7);
    this.o.updateMatrix();
    this.mark.setMatrixAt(this.nm, this.o.matrix);
    this.fas.setXY(this.nm++, klam(f), syns);
  }
  /** Sist i varje bild. */
  klart() {
    for (const [m, n] of [[this.sten, this.ns], [this.linje, this.ns], [this.svans, this.nv], [this.mark, this.nm]] as const) (m.count = n), (m.visible = n > 0);
    for (const a of [this.sten.instanceMatrix, this.svans.instanceMatrix, this.mark.instanceMatrix, this.het, this.glans, this.fas]) a.needsUpdate = true;
    this.ns = this.nv = this.nm = 0;
  }
}
const PI2 = Math.PI / 2, FRAM = new THREE.Vector3(0, 0, 1);
/** Stenens väg genom himlen: den kommer högt ur mörkret långt fram och slår ner där märket är. f går från 0 till 1. */
export function fallet(x: number, y: number, z: number, f: number, sida: number, langt = 56): { p: P3; bak: P3 } {
  const bak: P3 = [0.34 * sida, 0.62, -0.7], q = (1 - klam(f)) * langt;
  return { p: [x + bak[0] * q, y + bak[1] * q, z + bak[2] * q], bak };
}
/** Hur varm en sten är så lång tid efter att den slog ner. */
export const svalnar = (tid: number) => max(0.12, 1 - 0.88 * mjuk(tid / 6));
