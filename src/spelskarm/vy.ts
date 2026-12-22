import * as THREE from 'three';
import { INST } from '../installningar';
import type { Karaktar } from '../karaktarer';
import type { HundLage } from '../regler/varld';

const BLACK = '#231a26';
const ramp = new THREE.DataTexture(new Uint8Array([150, 215, 255].flatMap((v) => [v, v, v, 255])), 3, 1);
ramp.needsUpdate = true;
const ton = (color: string) => new THREE.MeshToonMaterial({ color, gradientMap: ramp });
const kontur = new THREE.MeshBasicMaterial({ color: BLACK, side: THREE.BackSide });

/** Enkel figur för etapp 1. De riktiga hundarna från skisserna kommer i etapp 2. */
function figur(k: Karaktar) {
  const { radie: r, hojd: h } = k.kropp;
  const g = new THREE.Group();
  const del = (geo: THREE.BufferGeometry, farg: string, x: number, y: number, z: number, s = 1) => {
    const m = new THREE.Mesh(geo, ton(farg));
    m.castShadow = true;
    m.position.set(x, y, z);
    m.scale.setScalar(s);
    const kant = new THREE.Mesh(geo, kontur);
    geo.computeBoundingSphere();
    kant.scale.setScalar(1 + 0.045 / geo.boundingSphere!.radius);
    m.add(kant);
    g.add(m);
    return m;
  };
  del(new THREE.CapsuleGeometry(r * 0.8, r * 0.9, 8, 20).rotateX(Math.PI / 2), k.farg, 0, h * 0.42, 0);
  del(new THREE.SphereGeometry(r * 0.78, 24, 18), k.farg, 0, h * 0.82, r * 0.75);
  del(new THREE.SphereGeometry(r * 0.36, 18, 14), k.pals.ljus, 0, h * 0.74, r * 1.45);
  del(new THREE.SphereGeometry(r * 0.17, 14, 10), k.pals.nos, 0, h * 0.8, r * 1.78);
  for (const s of [-1, 1]) {
    const ora = del(new THREE.SphereGeometry(r * 0.3, 14, 10).scale(0.6, 1.25, 0.6), k.pals.mork, s * r * 0.68, h * 0.82 + r * (k.ansikte.oron === 'hangande' ? 0.1 : 0.62), r * 0.7);
    ora.rotation.z = s * (k.ansikte.oron === 'hangande' ? 0.25 : -0.5);
    const oga = new THREE.Mesh(new THREE.SphereGeometry(r * 0.12, 10, 8), new THREE.MeshBasicMaterial({ color: BLACK }));
    oga.position.set(s * r * 0.32, h * 0.9, r * 1.43);
    g.add(oga);
    for (const z of [-1, 1]) del(new THREE.CapsuleGeometry(r * 0.2, h * 0.14, 5, 10), k.pals.ljus, s * r * 0.45, h * 0.15, z * r * 0.7);
  }
  const svans = del(new THREE.CapsuleGeometry(r * 0.16, r * 0.7, 6, 10).translate(0, r * 0.4, 0), k.pals.mork, 0, h * 0.55, -r * 1.15);
  return { g, svans };
}

/** Rund markskugga med spelarens färg och form, alltid rakt under hunden. */
function marke(k: Karaktar) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d')!;
  x.fillStyle = 'rgba(35,26,38,.38)';
  x.beginPath();
  x.arc(128, 128, 88, 0, 7);
  x.fill();
  x.strokeStyle = k.farg;
  x.lineWidth = 18;
  x.beginPath();
  for (let i = 0; i <= 200; i++) {
    const a = (i / 200) * Math.PI * 2;
    const r = k.form === 'vag' ? 106 + Math.sin(a * 12) * 8 : 106;
    x.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r);
  }
  x.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
  m.scale.setScalar(k.kropp.radie * 3.6);
  return m;
}

export class Vy {
  private r: THREE.WebGLRenderer;
  private scen = new THREE.Scene();
  private kam = new THREE.PerspectiveCamera(36, 1, 0.5, 200);
  private hundar;
  private storlek = '';
  /** Andel av bredden som panelen täcker, så att ytan hamnar bredvid den. */
  panel = 0;

  constructor(canvas: HTMLCanvasElement, private karaktarer: [Karaktar, Karaktar]) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.r.shadowMap.enabled = true;
    const s = this.scen;
    s.background = new THREE.Color('#ffe08f');
    s.add(new THREE.HemisphereLight('#ffffff', '#d9b58c', 1.7));
    const sol = new THREE.DirectionalLight('#fff0d6', 2);
    sol.position.set(-8, 18, 8);
    sol.castShadow = true;
    sol.shadow.mapSize.set(2048, 2048);
    Object.assign(sol.shadow.camera, { left: -15, right: 15, top: 13, bottom: -13, near: 1, far: 45 });
    s.add(sol);
    this.byggYta();
    this.hundar = karaktarer.map((k) => {
      const f = figur(k);
      const m = marke(k);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 8, 64).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: k.farg, transparent: true }));
      ring.visible = false;
      s.add(f.g, m, ring);
      return { ...f, m, ring, ringTid: 9, sett: 0, press: 0, mark: true };
    });
  }

  private byggYta() {
    const { bredd: b, djup: d } = INST.yta;
    const platta = (w: number, l: number, h: number, y: number, farg: string) => {
      const hr = 1.2;
      const f = new THREE.Shape();
      f.moveTo(-w / 2 + hr, -l / 2);
      for (const [x, z, a] of [[w / 2 - hr, -l / 2 + hr, -Math.PI / 2], [w / 2 - hr, l / 2 - hr, 0], [-w / 2 + hr, l / 2 - hr, Math.PI / 2], [-w / 2 + hr, -l / 2 + hr, Math.PI]]) f.absarc(x, z, hr, a, a + Math.PI / 2, false);
      const m = new THREE.Mesh(new THREE.ExtrudeGeometry(f, { depth: h, bevelEnabled: false, curveSegments: 10 }).rotateX(-Math.PI / 2), ton(farg));
      m.position.y = y;
      m.receiveShadow = true;
      this.scen.add(m);
    };
    platta(b + 1, d + 1, 0.7, -0.9, BLACK);
    platta(b + 0.8, d + 0.8, 0.8, -0.85, '#c9653f');
    platta(b + 0.6, d + 0.6, 0.06, -0.06, '#a9d977');
    const flackar = new THREE.InstancedMesh(new THREE.CircleGeometry(0.16, 12).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#8cc45c' }), 130);
    const m = new THREE.Matrix4();
    for (let i = 0; i < 130; i++) {
      const u = (i * 0.61803) % 1, v = (i * 0.38197 * 1.7) % 1;
      flackar.setMatrixAt(i, m.makeScale(1 + (i % 3) * 0.5, 1, 0.6 + (i % 2) * 0.4).setPosition((u - 0.5) * b, 0.012, (v - 0.5) * d));
    }
    this.scen.add(flackar);
  }

  /** Mellanläget mellan två fysiksteg ger mjuk rörelse på alla skärmar. */
  rita(fore: HundLage[], nu: HundLage[], andel: number, t: number, dt: number) {
    this.passa();
    this.hundar.forEach((q, i) => {
      const a = fore[i], b = nu[i], k = this.karaktarer[i];
      const L = (x: number, y: number) => x + (y - x) * andel;
      const y = L(a.y, b.y), fart = Math.hypot(b.vx, b.vz) / INST.rorelse.fart;
      if (b.paMarken && !q.mark) q.press = 1;
      q.mark = b.paMarken;
      q.press = Math.max(0, q.press - dt * 7);
      const strack = 1 + (b.paMarken ? 0 : 0.14) - q.press * 0.22 + Math.sin(t * 2.4 + i) * 0.012;
      const vrid = Math.atan2(Math.sin(b.vinkel - a.vinkel), Math.cos(b.vinkel - a.vinkel));
      q.g.position.set(L(a.x, b.x), y + (b.paMarken ? Math.abs(Math.sin(t * 15)) * 0.09 * fart : 0), L(a.z, b.z));
      q.g.rotation.set(0, a.vinkel + vrid * andel, 0);
      q.g.scale.set(1 / Math.sqrt(strack), strack, 1 / Math.sqrt(strack));
      q.svans.rotation.set(-0.6, 0, Math.sin(t * (6 + fart * 8) + i) * 0.6);
      q.m.position.set(q.g.position.x, 0.03, q.g.position.z);
      q.m.scale.setScalar(k.kropp.radie * 3.6 * (1 - Math.min(0.3, y * 0.15)));
      if (b.antalFormaga !== q.sett) {
        q.sett = b.antalFormaga;
        q.ringTid = 0;
      }
      q.ringTid += dt;
      const f = Math.min(1, q.ringTid / 0.5);
      // Skallet växer utåt. Klibbet drar ihop sig och ligger kvar så länge knappen hålls in.
      const klibb = k.formaga === 'klibb';
      q.ring.visible = f < 1 || (klibb && b.hallerFormaga);
      q.ring.position.set(q.g.position.x, y + 0.25, q.g.position.z);
      q.ring.scale.setScalar(klibb ? 2 - f * 0.9 : 0.4 + 5.6 * (1 - (1 - f) ** 2));
      (q.ring.material as THREE.MeshBasicMaterial).opacity = klibb ? 1 : 1 - f * f;
    });
    this.r.render(this.scen, this.kam);
  }

  private passa() {
    const w = innerWidth, h = innerHeight, s = `${w} ${h} ${this.panel}`;
    if (s === this.storlek) return;
    this.storlek = s;
    this.r.setPixelRatio(Math.min(2, devicePixelRatio));
    this.r.setSize(w, h, false);
    const fri = w * (1 - this.panel);
    // Hela ytan ska synas i den fria delen av bilden.
    const avst = 22.5 * Math.max(1, 1.62 / (fri / h));
    this.kam.aspect = w / h;
    this.kam.position.set(0, avst * 0.78, avst * 0.72);
    this.kam.lookAt(0, 0, 0);
    this.kam.setViewOffset(w, h, (w - fri) / 2, -h * 0.035, w, h);
  }

  info() {
    return this.r.info.render;
  }
}
