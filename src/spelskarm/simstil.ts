import type { Karaktar } from '../karaktarer';
import type { Simmare } from '../regler/simning';
import type { HundLage } from '../regler/varld';
import { YTAN } from '../varldar/korallrevet';
import type { Hund } from './hund';

const klam = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), mjuk = (v: number) => { const q = klam(v, 0, 1); return q * q * (3 - 2 * q); };
interface Stil { sim: number; vagg: number; pitch: number; roll: number; paddla: number; settTag: number; tagTid: number; sista: number; hojd: number; ner: number }
const stilar = new WeakMap<Hund, Stil>();

/** Hunden simmar: kroppen lägger sig framåt i farten och reser sig vid simtagen, och tassarna hundsimmar. På botten går den som vanligt, men i ultrarapid. Svaret är hur mycket den simmar, 0 till 1. */
export function simstil(hund: Hund, k: Karaktar, h: HundLage, s: Simmare, t: number, dt: number) {
  const q = stilar.get(hund) ?? { sim: 0, vagg: 0, pitch: 0, roll: 0, paddla: 0, settTag: s.antal, tagTid: 9, sista: h.vinkel, hojd: 1, ner: hund.f.kropp.position.y }, { f } = hund;
  stilar.set(hund, q);
  q.sim += ((s.botten || h.ombord ? 0 : 1) - q.sim) * Math.min(1, dt * (h.dricker ? 20 : 7));
  if (s.antal !== q.settTag) (q.settTag = s.antal), (q.tagTid = 0);
  q.tagTid += dt;
  const fart = Math.hypot(h.vx, h.vz), tag = q.tagTid < 0.5 ? Math.sin(Math.min(1, q.tagTid / 0.12) * Math.PI * 0.5) * (1 - mjuk((q.tagTid - 0.1) / 0.4)) : 0;
  const svang = Math.atan2(Math.sin(h.vinkel - q.sista), Math.cos(h.vinkel - q.sista)) / Math.max(dt, 0.004);
  q.sista = h.vinkel;
  // Mot en vägg reser den sig utmed den, så att huvudet inte hamnar i revet.
  const mot = klam((Math.sin(h.vinkel) * s.mot[0] + Math.cos(h.vinkel) * s.mot[1]) / 1.4, 0, 1);
  q.vagg += (mot - q.vagg) * Math.min(1, dt * (mot > q.vagg ? 18 : 3.5));
  // Nosen uppåt när den stiger och lite nedåt när den sjunker framåt.
  q.pitch += (klam(-h.vy * 0.15 + fart * 0.045, -0.75, 0.45) * (1 - q.vagg) - 1.15 * q.vagg - q.pitch) * Math.min(1, dt * (7 + 9 * q.vagg));
  q.roll += (klam(-svang * 0.09, -0.5, 0.5) + Math.sin(t * 1.7 + (h.x > 0 ? 1 : 0)) * 0.05 - q.roll) * Math.min(1, dt * 5);
  q.paddla += dt * (4.5 + fart * 1.5);
  // I vattnet landar den mjukt: benen fjädrar i lugn och ro i stället för att hela hunden trycks ihop på en gång.
  const mjukt = h.y < YTAN - 1 ? Math.min(1, dt * 11) : 1;
  q.hojd += (f.g.scale.y - q.hojd) * mjukt;
  q.ner += (f.kropp.position.y - q.ner) * mjukt;
  f.g.scale.set(1 / Math.sqrt(q.hojd), q.hojd, 1 / Math.sqrt(q.hojd));
  f.kropp.position.y = q.ner;
  if (q.sim < 0.01) return 0;
  const a = q.sim, mitt = k.kropp.hojd * 0.5, p = q.pitch * a, nos = f.g.rotation.y;
  // Vrids runt kroppens mitt, inte runt tassarna. Det läggs ovanpå en volt, eller sättet att stå när den dricker.
  const v = f.g.rotation.x, skjut = (Math.sin(v + p) - Math.sin(v)) * mitt + q.vagg * a * k.kropp.hojd * 0.24;
  f.g.rotation.x = v + p;
  f.g.rotation.z = q.roll * a;
  f.g.position.x -= Math.sin(nos) * skjut;
  f.g.position.z -= Math.cos(nos) * skjut;
  f.g.position.y += (Math.cos(v) - Math.cos(v + p)) * mitt + Math.sin(t * 2.1 + h.x) * 0.03 * a;
  for (const { m, fram, sida } of f.ben) {
    const fas = q.paddla + (sida * fram > 0 ? 0 : Math.PI), hund = (fram > 0 ? -0.55 : 0.5) + Math.sin(fas) * (fram > 0 ? 0.75 : 0.6), svep = fram > 0 ? 0.95 : 1.15;
    const mal = hund * (1 - tag) + svep * tag;
    m.rotation.x += (mal - m.rotation.x) * a;
    m.rotation.z = sida * a * (0.16 + tag * 0.35 + Math.cos(fas) * 0.12);
  }
  return q.sim;
}
