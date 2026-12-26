import * as THREE from 'three';
import { DAMM, LYSSNAREN, OBELISK, OKEN } from '../../varldar/oknen';
import { halvhog } from '../benhogar';
import { benform, boll, brada, cyl, farga, glsl, ihop, kantad, pa, ring, ror, svarv, vattenmaterial } from '../former';
import { Samling } from '../kontor/samling';
import { snitt, type Snitt } from '../kontor/snitt';
import { Visare } from '../pilar';
import { darr, knappover, mjuk, mot, nara, Tassplats, type Del, type Scen } from './del';
import { F, SAND, sol, STEN } from './farg';
import { guldring, obelisk, P, pelare, sten, tecken, tona, type G, type V3 } from './form';
import { flytta, GULDSNITT, skarm } from './stilla';
import { oppna } from './tempel';

/**
 * Soluret. Den stora drar runt visaren, och solen på sin arm följer med, precis som den riktiga på himlen. Obeliskens skugga är vägen ut till ön.
 * Där lyssnar ett mindre solur. Varje skall får det att slå en timme, och pelarnas skuggor byter sida.
 */
const { visare: D, o: ON, rad, vag } = OKEN.solur, DYN = OKEN.dyn, { sin, cos } = Math;
const Z = new THREE.Vector3(0, 0, 1);
/** Vattnet i dammen: turkost över ett rutat golv, och så blankt att solen ligger och glittrar i det. */
export const okenvatten = (namn: string, botten = 1, extra = '', huvud = '', uniformer: Record<string, THREE.IUniform> = {}) => vattenmaterial(namn, `
vec2 kv=(vQ.xz+vec2(b-.5,a-.5)*vec2(.5,.7))/.92,kr=fract(kv);float fog=smoothstep(.02,.09,min(min(kr.x,1.-kr.x),min(kr.y,1.-kr.y)));
vec3 bv=mix(${glsl('#1795a6')},${glsl('#3cc4c0')},smoothstep(.25,.75,a*.7+b*.3));
bv=mix(bv*mix(1.,.86+.14*fog,${botten.toFixed(2)}),${glsl('#8fe9dc')},smoothstep(.6,.76,b+c*.14)*.5);
vec3 nv=normalize(vec3((n3(vec3(vQ.x*2.1,tid*.7,vQ.z*3.4))-.5)*.34,1.,(n3(vec3(vQ.x*2.3+9.,tid*.6,vQ.z*3.1))-.5)*.34)),hv=normalize(normalize(cameraPosition-vQ)+sold);
float bl=pow(max(dot(nv,hv),0.),160.);
bv=mix(bv,vec3(1.,.96,.8),smoothstep(.2,.55,bl)*.9*(1.-mork));
bv=mix(bv,vec3(1.),smoothstep(.55,.6,glitter)*.5);
${extra}diffuseColor.rgb=bv*mix(vec3(1.),vec3(.34,.36,.78),mork);`, { huvud: 'uniform vec3 sold;uniform float mork;\n' + huvud, uniformer: { sold: sol.dir, mork: sol.mork, ...uniformer } });
export const YTAN = -0.55;

/** Dammen: en kant av slipad kalksten, kakel i lapis och turkos på insidan, och vattnet. */
function dammen({ vy, fast }: Scen) {
  const { x0, x1, z0, z1 } = DAMM, [ox, oz, or] = ON, n = 14, L = (z0 - z1) / n, bx = (x1 - x0) / 4;
  const kant = (x: number, z: number, b: number, d: number, fro: number) => fast.sten.lagg(sten(b, 0.32, d, fro, ['#fff3da', '#e7c398'], 0.07), x, -0.27, z);
  const kakel = (x: number, z: number, b: number, d: number) => { for (const [y, h, f] of [[-0.12, 0.2, F.lapis], [-0.25, 0.06, F.guld], [-0.95, 1.4, F.turkos]] as const) fast.sten.lagg(brada(b, h, d, f), x, y, z); };
  for (const [x, s] of [[x0, -1], [x1, 1]] as const) for (let i = 0; i < n; i++) {
    const z = z0 - (i + 0.5) * L, vid = s < 0 && Math.abs(z - oz) < or - 0.1;
    if (!vid) kant(x + s * 0.3, z, 0.7, L - 0.05, i + s * 9), kakel(x + s * 0.02, z, 0.1, L);
  }
  for (const [z, s] of [[z0, 1], [z1, -1]] as const) for (let i = 0; i < 4; i++) kant(x0 + (i + 0.5) * bx, z + s * 0.3, bx - 0.05, 0.7, i + s * 5), s < 0 && kakel(x0 + (i + 0.5) * bx, z - 0.02, bx, 0.1);
  for (const x of [x0 - 0.3, x1 + 0.3]) for (const z of [z0 + 0.3, z1 - 0.3]) fast.sten.lagg(sten(0.86, 0.5, 0.86, x * 3 + z, ['#fff3da', '#e7c398'], 0.09), x, -0.38, z), fast.guld.lagg(boll(0.17, F.guld, 12), x, 0.2, z);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z0 - z1).rotateX(-P / 2), okenvatten('okendamm'));
  m.position.set((x0 + x1) / 2, YTAN, (z0 + z1) / 2);
  vy.rot.add(m);
  vy.bitar.push({ g: m, z: m.position.z, d: z0 - z1 });
  const annars = vy.vattenyta;
  vy.vattenyta = (x, z) => (z < z0 + 1 && z > z1 - 1 ? YTAN : annars(x, z));
  // Ön: en rund sval sten med ett blått band.
  fast.sval.lagg(svarv([[0.01, -1.75], [or - 0.16, -1.75], [or - 0.02, -0.5], [or, -0.12], [or - 0.05, -0.02], [or - 0.16, 0.035], [0.01, 0.035]], tona('#6f80b4', '#c9d3ea', -0.9, 0), 40), ox, 0, oz);
  fast.sten.lagg(guldring(or - 0.34, 0.045, F.lapisljus, 44), ox, 0.03, oz);
}

export function soluret(s: Scen): Del {
  const { vy, o, liten, stor, fast } = s, q = o.solur, H = vy.v.hundar, guld = new Samling(0.04), farg = new Samling();
  dammen(s);

  // ---------- Det stora soluret ----------
  const { x, z } = D;
  fast.sten.lagg(svarv([[0.01, 0], [1.2, 0], [1.2, 0.14], [1.08, 0.2], [0.93, 0.28], [0.9, 1.18], [0.97, 1.26], [1.04, 1.34], [1.04, 1.46], [0.97, 1.5], [0.01, 1.5]], tona('#e9b984', STEN.ljus, 0, 1.2), 32), x, 0, z);
  fast.sten.lagg(svarv([[0.905, 0.36], [0.93, 0.38], [0.93, 0.5], [0.905, 0.52]], F.lapis, 32), x, 0, z).lagg(svarv([[0.905, 1.02], [0.93, 1.04], [0.93, 1.14], [0.905, 1.16]], F.turkos, 32), x, 0, z);
  fast.guld.lagg(ihop([svarv([[0.01, 0], [0.86, 0], [0.86, 0.05], [0.8, 0.08], [0.01, 0.08]], F.guld, 32), ...Array.from({ length: 12 }, (_, i) => pa(brada(0.05, 0.05, i % 3 ? 0.14 : 0.24, F.guldmork), sin((i / 12) * 2 * P) * 0.66, 0.09, cos((i / 12) * 2 * P) * 0.66, [0, (i / 12) * 2 * P, 0]))]), x, 1.5, z);
  // Banan i golvet, som visaren går längs: från den lilla prickens håll till den stora ädelstenen.
  const bana = (f: number, r: number): V3 => { const a = D.fran + (D.till - D.fran) * f; return [sin(a) * r, 0.01, cos(a) * r]; };
  fast.guld.lagg(ihop([
    kantad(pa(ror(Array.from({ length: 24 }, (_, i) => bana(i / 23, 3.72)), 0.055, F.guld, 60, 6), 0, 0, 0, [0, 0, 0], [1, 0.7, 1]), 0.6),
    ...Array.from({ length: 8 }, (_, i) => { const f = i / 7, [a, , b] = bana(f, 3.72), r = 0.1 + f * 0.09; return kantad(pa(cyl(r, r * 1.15, 0.07, i % 2 ? F.guldmork : F.guld, 14), a, 0.02, b), 0.8); }),
  ]), x, 0, z);
  const [gx, , gz] = bana(1, 3.72);
  fast.sten.lagg(pa(boll(0.24, F.turkosljus, 14), 0, 0, 0, [0, 0, 0], [1, 0.45, 1]), x + gx, 0.06, z + gz);
  const visare = new THREE.Group(), arm = new THREE.Group();
  vy.rot.add(visare, arm);
  visare.position.set(x, 0.78, z);
  visare.add(
    guld.sak([
      guldring(1.0, 0.085, F.guld, 36), kantad(pa(farga(new THREE.CylinderGeometry(0.075, 0.12, 1.32, 12).rotateX(P / 2), F.guld), 0, 0, 1.62)), kantad(pa(farga(new THREE.CylinderGeometry(0.08, 0.08, 0.7, 12).rotateX(P / 2), F.guld), 0, 0, -1.28)),
      kantad(pa(boll(0.25, F.guld, 16), 0, 0, -1.7)), kantad(pa(boll(0.14, F.guldljus, 12), 0, 0, 2.3)),
      ...[-1, 1].map((k) => kantad(pa(farga(new THREE.ConeGeometry(0.13, 0.42, 4), F.guldljus), k * 0.2, 0, 1.86, [P / 2, 0, k * 0.9], [1, 1, 0.5]))),
    ].map((g) => kantad(g))),
    farg.sak([kantad(pa(ring(0.24, 0.06, F.vit, P * 2, [8, 22]), 0, 0, 2.62, [0, P / 2, 0])), ...[0, 1, 2].map((i) => kantad(pa(cyl(0.065, 0.075, 0.09, i % 2 ? F.vit : F.korall, 10), 0, -0.29 - i * 0.075, 2.62))), kantad(pa(cyl(0.05, 0.12, 0.24, F.korall, 10), 0, -0.6, 2.62))]),
  );
  // Armen med solen, som alltid pekar mot den riktiga.
  fast.guld.lagg(ihop([svarv([[0.01, 0], [0.24, 0], [0.2, 0.12], [0.085, 0.24], [0.07, 1.05], [0.01, 1.05]], F.guld, 16), pa(boll(0.17, F.guldljus, 14), 0, 1.08, 0)]), x, 1.56, z);
  arm.position.set(x, 2.64, z);
  arm.add(guld.sak([
    kantad(farga(new THREE.CylinderGeometry(0.05, 0.05, 1.0, 10).rotateX(P / 2).translate(0, 0, 0.62), F.guldmork)), kantad(pa(boll(0.4, F.guldljus, 20), 0, 0, 1.45)), kantad(pa(ring(0.52, 0.05, F.guld, P * 2, [8, 30]), 0, 0, 1.45)),
    ...Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * P * 2; return kantad(pa(farga(new THREE.ConeGeometry(0.1, i % 2 ? 0.24 : 0.36, 6), F.guld), cos(a) * 0.68, sin(a) * 0.68, 1.45, [0, 0, a - P / 2], [1, 1, 0.6])); }),
  ]));
  vy.grepp.set('visaren', () => { const [a, b] = q.spets(0.12); return { p: [a, 0.8, b], r: 0.1, ut: 0.42 }; });
  const taget = new Tassplats(vy, 'klibb', x, 0.02, z, 'hall', 0.95), pil = new Visare('klibb');
  vy.rot.add(pil.g);

  // ---------- Obelisken och pelarna ----------
  const steg = (r: number, h: number) => svarv([[0.01, 0], [r, 0], [r, 0.34], [r - 0.05, 0.42], [r - 0.05, h - 0.62], [r, h - 0.54], [r, h - 0.3], [r - 0.12, h - 0.2], [r - 0.12, h - 0.02], [r - 0.18, h], [0.01, h]], tona('#e6b27c', STEN.ljus, 0, h * 0.8), 40);
  const hoga: G[] = [], hog = (g: G, x_: number, y: number, z_: number) => { hoga.push(flytta(kantad(g), x_, y, z_)); };
  hog(steg(2.2, 1.9), OBELISK.x, 0, OBELISK.z);
  hog(ihop(Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * P * 2; return pa(tecken[(['tass', 'sol', 'ben'] as const)[i % 3]]([F.lapis, F.turkos, F.korall][i % 3]), sin(a) * 2.14, 0.82, cos(a) * 2.14, [0, a, 0], [1.3, 1.3, 1]); })), OBELISK.x, 0, OBELISK.z);
  hog(obelisk(OBELISK.h - 1.7, OBELISK.r, 2), OBELISK.x, 1.7, OBELISK.z);
  const idammen: { q: Snitt; x: number; z: number }[] = [];
  OKEN.hetta.stolpar.slice(1).forEach((p, i) => {
    const ivattnet = p.x < DAMM.x1, g = pelare(p.h + (ivattnet ? 1.6 : 0), p.r * 0.9, i, i % 2 ? [F.turkos, F.lapis, F.korall] : [F.lapis, F.turkos, F.korall]);
    if (!ivattnet) return hog(g, p.x, 0, p.z);
    // Kameran åker förbi pelarna i dammen. Var och en har därför en egen öppning, så att den försvinner när hundarna är förbi den.
    const q = snitt('', 'okenpelare');
    skarm(vy, p.z, 3, [flytta(kantad(g), p.x, -1.6, p.z)], 0.05, q);
    idammen.push({ q, x: p.x, z: p.z });
  });
  // De är så höga att de kan hamna framför en hund. Då blir det ett titthål i dem.
  skarm(vy, -25, 26, hoga);
  // Skuggan där den lilla ska vara, och nästa skugga på den storas väg.
  const iskuggan = new Tassplats(vy, 'skall', 0, 0.03, 0), nastaskugga = new Tassplats(vy, 'klibb', vag.x, 0.03, rad[0].z);

  // ---------- Soluret som lyssnar ----------
  const [lx, ly, lz] = LYSSNAREN, tavla = new THREE.Group(), hand = new THREE.Group(), ora = new THREE.Group();
  fast.sten.lagg(svarv([[0.01, -1.7], [0.52, -1.7], [0.46, -0.3], [0.36, -0.1], [0.28, 0.1], [0.25, ly - 0.5], [0.42, ly - 0.3], [0.5, ly - 0.24], [0.01, ly - 0.24]], tona('#e6b27c', STEN.ljus, -0.5, 1), 22), lx, 0, lz);
  tavla.position.set(lx, ly + 0.3, lz);
  tavla.rotation.set(-0.5, -0.32, 0, 'YXZ');
  tavla.add(guld.sak([
    kantad(farga(new THREE.CylinderGeometry(0.78, 0.7, 0.13, 34).rotateX(P / 2), F.guld)), ...Array.from({ length: 7 }, (_, i) => { const a = (i / 6) * P; return kantad(pa(brada(0.06, i % 3 ? 0.14 : 0.24, 0.05, F.guldmork), cos(a) * 0.58, sin(a) * 0.58, 0.075, [0, 0, a - P / 2]), 0.4); }),
  ]), farg.sak([kantad(pa(ring(0.8, 0.075, F.lapis, P * 2, [10, 40]), 0, 0, 0)), kantad(pa(boll(0.13, F.turkosljus, 12), 0, 0, 0.12))]));
  hand.position.set(0, 0, 0.12);
  hand.add(farg.sak([kantad(pa(farga(new THREE.ConeGeometry(0.1, 0.62, 4), F.vit), 0, 0.31, 0, [0, 0, 0], [1, 1, 0.4]))]));
  tavla.add(hand);
  // Det blå örat, vänt mot ön.
  ora.position.set(lx - 0.42, ly - 0.02, lz + 0.22);
  ora.rotation.set(0, -P / 2 + 0.5, 0);
  ora.add(farg.sak([kantad(farga(new THREE.LatheGeometry([[0.05, 0], [0.09, 0.14], [0.13, 0.32], [0.24, 0.5], [0.42, 0.62], [0.45, 0.65], [0.4, 0.64], [0.2, 0.5], [0.01, 0.34]].map(([a, b]) => new THREE.Vector2(a, b)), 22).rotateX(P / 2), (_x, _y, w) => (w > 0.6 ? '#bfe0ff' : w > 0.3 ? '#4a9ff0' : '#2f7fd8')))]));
  vy.rot.add(tavla, ora);
  const paon = new Tassplats(vy, 'skall', ON[0], 0.05, ON[1], 'klick', 0.98), tryck = knappover(vy, 'skall', lx, ly + 1.75, lz, 0.6);

  // ---------- Den lilla dynen med guldbenet ----------
  const sand = (x_: number, y: number, z_: number) => (y > 0.5 ? SAND.ljus : sin(x_ * 7 + z_ * 5) > 0.3 ? SAND.rosa : SAND.mellan), halva = () => halvhog([[0, 0.66], [0.18, 0.63], [0.4, 0.5], [0.62, 0.3], [0.82, 0.12], [1, -0.03]], 1.05, 1, 0.34).map((g, i) => kantad(farga(g, i ? (_x, y) => (y > 0.5 ? SAND.rosa : SAND.mork) : sand)));
  const halvor = [0, 1].map((i) => { const g = new THREE.Group(); g.position.set(DYN.x, 0, DYN.z); g.rotation.y = i * P; g.add(farg.sak(halva())); vy.rot.add(g); return g; }), spets = guld.lagg(vy, kantad(benform(F.guld)), DYN.x, 0.5, DYN.z), dynring = vy.ring(1.5, 'alla', 'flera', DYN.x, 0.05, DYN.z, 2 * DYN.tag), kvar = [1, 1];
  spets.rotation.set(0.2, 0.5, 1.15);
  guld.bygg(vy, -18, 34, GULDSNITT);
  farg.bygg(vy, -18, 34);

  const pek = new THREE.Vector3();
  let lutar = 0;
  return {
    rita(_b, t, dt) {
      if (!nara(vy, 4, -38, 34, 14)) return;
      const L = H[liten], S = H[stor], [hx, hz] = q.spets(0.4), iDag = q.lage === 'dag' || q.forbi;
      const kam = vy.kamera?.position.z ?? 0, sist = Math.max(L.z, S.z);
      for (const { q: p, x: px, z: pz } of idammen) oppna(p, mjuk(kam - pz, 10.5, 7.5) * mjuk(pz - sist, 0.5, 2.5), px, 3, pz - 6, 14);
      // Visaren och armen med solen.
      visare.rotation.y = q.vinkel;
      lutar = mot(lutar, q.haller ? 0.03 : 0, 8, dt);
      visare.rotation.x = lutar + (q.haller ? 0 : Math.sin(t * 2.1) * 0.012);
      arm.quaternion.setFromUnitVectors(Z, pek.set(...o.sol.dir));
      const behover = !iDag && !q.framme && q.del < 0.999, skugga = o.sol.skuggan(OBELISK), med = o.sol.svalt(L.x, L.z) === 'obelisk';
      taget.g.position.set(hx, 0.03, hz);
      taget.rita(t, dt, (behover || q.haller) && Math.hypot(S.x - hx, S.z - hz) < 13, Math.hypot(S.x - hx, S.z - hz) < 1.4, q.haller);
      pil.g.position.set(hx, 2.5, hz);
      const [ex, ez] = q.framat;
      pil.rita(t, dt, q.haller && q.del < 0.98 && (med || q.pa(L)), Math.atan2(-ex, -ez));
      // Där skuggan är som längst ut ska den lilla vara. Tassen följer med skuggan.
      const f = 0.9;
      iskuggan.g.position.set(skugga[0] + (skugga[2] - skugga[0]) * f, 0.03, skugga[1] + (skugga[3] - skugga[1]) * f);
      iskuggan.rita(t, dt, q.lage === 'visare' && !q.framme && !med && L.z > OKEN.solur.bortom);
      // På ön: skäll, så byter skuggorna sida.
      const pa = q.pa(L);
      paon.rita(t, dt, pa && !q.forbi, pa);
      tryck.rita(t, dt, pa && !q.forbi && q.redo > 0.35, true);
      const nr = rad.findIndex((r) => S.z > r.z + 0.9 && o.sol.svalt(vag.x, r.z) === r.id), n = nr < 0 ? null : rad[nr];
      if (n) nastaskugga.g.position.z = n.z;
      nastaskugga.rita(t, dt, !!n && q.lage === 'timmar' && S.z < vag.fran + 7 && Math.abs(S.z - n.z) < 8);
      // Tavlan skakar till, och visaren på den slår över åt andra hållet.
      const ut = darr(q.slog, 30, 4), mal = q.lage === 'timmar' ? (q.timme ? -1 : 1) * 1.15 : 0.2;
      tavla.rotation.z = ut * 0.12;
      ora.scale.setScalar(1 + ut * 0.22 + (pa && !q.forbi ? Math.max(0, Math.sin(t * 5)) * 0.05 : 0));
      hand.rotation.z = mot(hand.rotation.z, mal, 7, dt);
      // Dynen.
      halvor.forEach((g, i) => {
        kvar[i] = mot(kvar[i], o.dyn.klar || o.dyn.tag[i] >= DYN.tag ? 0 : 1 - 0.55 * (o.dyn.tag[i] / DYN.tag), 12, dt);
        g.visible = kvar[i] > 0.03;
        g.scale.set(1.12 - kvar[i] * 0.12, Math.max(0.01, kvar[i]), 1.12 - kvar[i] * 0.12);
      });
      spets.visible = !o.dyn.klar;
      spets.rotation.z = 1.15 + (o.dyn.pekar ? Math.sin(t * 16) * 0.07 * Math.max(0, Math.sin(t * 3)) : 0);
      dynring.rita(t, dt, { visa: o.dyn.pekar && vy.lockar(DYN.x, DYN.z, 9), nara: vy.lockar(DYN.x, DYN.z, 2.2), fyllt: [o.dyn.tag[0], o.dyn.tag[1]] });
    },
    handelse(_v, h) {
      if (h.typ === 'oken:timme') vy.puff(lx, ly + 0.5, lz + 0.3, '#ffe58a', 10, 3.4), vy.puff(ON[0], 0.7, ON[1], '#8ec5ff', 6, 2.4);
      if (h.typ === 'oken:klick') vy.puff(h.x, 0.9, h.z, '#ffe58a', 12, 3.6);
      if (h.typ === 'oken:puff') vy.puff(h.x, 0.08, h.z, h.hund === liten ? '#ffd9a0' : '#ffcf8f', 3, 1.5);
      if (h.typ === 'oken:graver') vy.puff(h.x, 0.3, h.z, SAND.mellan, 8, 3);
      if (h.typ === 'oken:pekar') vy.puff(DYN.x, 0.9, DYN.z, '#fff1b8', 6, 2);
    },
  };
}
